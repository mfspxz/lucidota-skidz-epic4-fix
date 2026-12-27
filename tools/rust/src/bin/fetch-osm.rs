//! fetch-osm — pull the frozen DTES-core OpenStreetMap extract.
//!
//! Rust port of tools/fetch_osm.py (Zack's order: all dev
//! tooling is Rust, no Python at runtime). POSTs one Overpass
//! query (highways, buildings, amenity/shop nodes and ways) for
//! the DTES core bbox to the kumi.systems mirror, falling back
//! to overpass-api.de, and writes the raw JSON response to
//! data/osm-dtes-core-raw.json — the frozen extract compile-world
//! builds world.json + collision.bin from (provenance:
//! data/PROVENANCE.md; ODbL attribution ships with the game).
//!
//! One deliberate addition over the Python: an optional
//! output-path argument (`fetch-osm [output-path]`) so the
//! owner can smoke-test a live fetch to a scratch path WITHOUT
//! overwriting the frozen extract. With no argument the output
//! path is exactly the Python's.
//!
//! HTTP: the Python used urllib; the port originally shelled
//! out to `curl`. INX-001 (org-026 adoption): HTTP is now the
//! estate's https-transport organelle (`ref-https-transport`)
//! in-process via `send_blocking` — the fetch-sro pattern. No
//! curl subprocess anywhere in this bin.

use std::collections::BTreeMap;
use std::env;
use std::fs;
use std::path::PathBuf;
use std::process::exit;
use std::time::{SystemTime, UNIX_EPOCH};

use ref_https_transport::{HttpsRequest, Method};
use serde_json::Value;

/// fetch_osm.py's BBOX: (south, west, north, east) of the DTES
/// core — 49.276..49.2845 N, -123.112..-123.075 W.
const BBOX: &str = "49.276,-123.112,49.2845,-123.075";

/// fetch_osm.py's query, verbatim; {BBOX} is substituted at all
/// six sites exactly as the Python f-string did.
const QUERY_TEMPLATE: &str = "[out:json][timeout:60];
(
  way[\"highway\"]({BBOX});
  way[\"building\"]({BBOX});
  node[\"amenity\"]({BBOX});
  node[\"shop\"]({BBOX});
  way[\"amenity\"]({BBOX});
  way[\"shop\"]({BBOX});
);
out body geom;";

/// Mirror order is the Python's: kumi.systems first, then
/// overpass-api.de; the first success wins.
const MIRRORS: [&str; 2] = [
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass-api.de/api/interpreter",
];

/// The User-Agent the Python sent.
const USER_AGENT: &str = "skidzontheblock-factory/1.0";

/// fetch_osm.py's urlopen timeout was 110s.
const TIMEOUT_MS: u64 = 110_000;

/// Repo root: the Python hardcoded the absolute output path.
/// The port follows the crate pattern (nim-package,
/// validate-features): derive it at compile time from
/// CARGO_MANIFEST_DIR (tools/rust/ -> parent -> parent) and
/// join data/osm-dtes-core-raw.json. Same result when built
/// in place.
fn default_output_path() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .and_then(|p| p.parent())
        .expect("tools/rust must live two levels below the repo root")
        .join("data/osm-dtes-core-raw.json")
}

/// urllib.parse.quote_plus: ASCII letters/digits and `_.-~`
/// pass through, space becomes `+`, every other byte is
/// percent-encoded with uppercase hex. (urlencode applies it
/// to the UTF-8 bytes of the value; the query is pure ASCII,
/// but the port encodes bytes so the rule holds generally.)
fn quote_plus(text: &str) -> String {
    let mut out = String::with_capacity(text.len() * 2);
    for &b in text.as_bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'_' | b'.' | b'-' | b'~' => {
                out.push(b as char)
            }
            b' ' => out.push('+'),
            _ => out.push_str(&format!("%{b:02X}")),
        }
    }
    out
}

/// POST the form body to one mirror via the https-transport
/// organelle (org-026, `send_blocking`) and return the raw
/// response bytes. Err carries a short failure description.
///
/// urllib raises on HTTP >= 400 (HTTPError) as well as on
/// transport errors, and the Python then tries the next mirror;
/// the transport returns statuses as data, so this caller
/// checks `status >= 400` itself — the `--fail` semantics the
/// curl version had. The Python's urllib also sent
/// `Accept-Encoding: identity`, so the raw bytes it wrote were
/// the uncompressed JSON; the same header is set here.
fn fetch(url: &str, body: &str) -> Result<Vec<u8>, String> {
    let req = HttpsRequest::new(Method::Post, url)
        .header("User-Agent", USER_AGENT)
        .header("Content-Type", "application/x-www-form-urlencoded")
        .header("Accept-Encoding", "identity")
        .body(body.as_bytes().to_vec())
        .timeout_ms(TIMEOUT_MS)
        // The DTES-core extract is ~4.2 MB; the cap exists so a
        // pathological response is an error, never a silently
        // truncated parse (fetch-sro pattern).
        .max_bytes(64 * 1024 * 1024);
    let resp = ref_https_transport::send_blocking(&req).map_err(|e| e.to_string())?;
    if resp.truncated {
        return Err("response exceeded the 64 MiB cap".to_string());
    }
    if resp.status >= 400 {
        return Err(format!("HTTP {}", resp.status));
    }
    Ok(resp.body)
}

/// (year, month, day) for a day count since 1970-01-01 —
/// Howard Hinnant's civil-from-days algorithm.
fn civil_from_days(z: i64) -> (i64, u32, u32) {
    let z = z + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = z - era * 146_097; // [0, 146096]
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365; // [0, 399]
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100); // [0, 365]
    let mp = (5 * doy + 2) / 153; // [0, 11]
    let d = (doy - (153 * mp + 2) / 5 + 1) as u32; // [1, 31]
    let m = if mp < 10 { mp + 3 } else { mp - 9 } as u32; // [1, 12]
    (if m <= 2 { y + 1 } else { y }, m, d)
}

/// datetime.datetime.now(timezone.utc).isoformat(): the
/// fraction (6 digits) appears only when microseconds are
/// nonzero, and the offset renders as +00:00.
fn iso_now_utc() -> String {
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default();
    let secs = now.as_secs() as i64;
    let micros = now.subsec_micros();
    let (y, m, d) = civil_from_days(secs.div_euclid(86_400));
    let sod = secs.rem_euclid(86_400);
    let (hh, mm, ss) = (sod / 3_600, (sod % 3_600) / 60, sod % 60);
    if micros == 0 {
        format!("{y:04}-{m:02}-{d:02}T{hh:02}:{mm:02}:{ss:02}+00:00")
    } else {
        format!("{y:04}-{m:02}-{d:02}T{hh:02}:{mm:02}:{ss:02}.{micros:06}+00:00")
    }
}

fn main() {
    // Port addition: optional output-path argument (see header).
    let out_path = env::args()
        .nth(1)
        .map(PathBuf::from)
        .unwrap_or_else(default_output_path);

    // urllib.parse.urlencode({"data": Q}): the body is
    // `data=` + quote_plus(query).
    let query = QUERY_TEMPLATE.replace("{BBOX}", BBOX);
    let body = format!("data={}", quote_plus(&query));

    // The Python's try-each-mirror loop: first success breaks;
    // if every mirror raises, print FETCH FAILED and exit 1.
    let mut raw: Option<Vec<u8>> = None;
    let mut used_url = "";
    let mut last_err = String::new();
    for url in MIRRORS {
        match fetch(url, &body) {
            Ok(bytes) => {
                raw = Some(bytes);
                used_url = url;
                break;
            }
            Err(e) => last_err = e,
        }
    }
    let raw = match raw {
        Some(bytes) => bytes,
        None => {
            println!("FETCH FAILED: {last_err}");
            exit(1);
        }
    };

    // The Python wrote the raw bytes first, then parsed them
    // for the summary; same order here (a parse failure leaves
    // the written file in place, as the Python's did).
    if let Err(e) = fs::write(&out_path, &raw) {
        eprintln!("fetch-osm: cannot write {}: {e}", out_path.display());
        exit(1);
    }
    let doc: Value = match serde_json::from_slice(&raw) {
        Ok(v) => v,
        Err(e) => {
            eprintln!("fetch-osm: response is not valid JSON: {e}");
            exit(1);
        }
    };

    let empty: Vec<Value> = Vec::new();
    let els: &[Value] = doc
        .get("elements")
        .and_then(Value::as_array)
        .unwrap_or(&empty);

    // Python Counter over (type, kind): kind is "building" if
    // the tags carry a building key, else "highway" if they
    // carry a highway key, else "poi". sorted() on the tuples
    // is lexicographic; BTreeMap iteration gives the same order.
    let mut kinds: BTreeMap<(String, String), usize> = BTreeMap::new();
    let mut named = 0usize;
    for e in els {
        let tags = e.get("tags");
        let has = |key: &str| tags.and_then(|t| t.get(key)).is_some();
        let kind = if has("building") {
            "building"
        } else if has("highway") {
            "highway"
        } else {
            "poi"
        };
        let ty = e.get("type").and_then(Value::as_str).unwrap_or("");
        *kinds.entry((ty.to_string(), kind.to_string())).or_insert(0) += 1;
        // named: tags.get("name") truthy in Python — a non-empty
        // string (or any other non-null value) counts.
        match tags.and_then(|t| t.get("name")) {
            Some(Value::String(s)) if !s.is_empty() => named += 1,
            Some(Value::Null) | None => {}
            Some(_) => named += 1,
        }
    }

    println!(
        "OK {} bytes, {} elements, named={}",
        raw.len(),
        els.len(),
        named
    );
    // Python print(k, v) renders the key tuple as ('way', 'poi').
    for ((ty, kind), count) in &kinds {
        println!("('{ty}', '{kind}') {count}");
    }
    println!("fetched: {} from: {}", iso_now_utc(), used_url);
}
