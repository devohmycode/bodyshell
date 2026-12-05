//! Changes to JSON documents: a merge patch (RFC 7396), and the undoing of one change over a document changed since.

use serde_json::{Map, Value};

/// Applies a JSON merge patch (RFC 7396): an object merges key by key, `null` removes a key, anything else replaces.
pub fn merge(target: &mut Value, patch: &Value) {
    let Value::Object(p) = patch else {
        *target = patch.clone();
        return;
    };
    if !target.is_object() {
        *target = Value::Object(Map::new());
    }
    let Value::Object(t) = target else { return };
    for (k, v) in p {
        if v.is_null() {
            t.shift_remove(k);
        } else {
            merge(t.entry(k.clone()).or_insert(Value::Null), v);
        }
    }
}

/// What one change did to a document: each place it changed, from what to what (`None`: absent).
type Diff = Vec<(Vec<String>, Option<Value>, Option<Value>)>;

fn diff(before: Option<&Value>, after: Option<&Value>, path: &mut Vec<String>, out: &mut Diff) {
    match (before, after) {
        (Some(Value::Object(b)), Some(Value::Object(a))) => {
            let mut keys: Vec<&String> = b.keys().collect();
            keys.extend(a.keys().filter(|k| !b.contains_key(*k)));
            for k in keys {
                path.push(k.clone());
                diff(b.get(k), a.get(k), path, out);
                path.pop();
            }
        }
        (b, a) if b != a => out.push((path.clone(), b.cloned(), a.cloned())),
        _ => {}
    }
}

fn get<'a>(v: &'a Value, path: &[String]) -> Option<&'a Value> {
    path.iter().try_fold(v, |v, k| v.get(k))
}

fn set(v: &mut Value, path: &[String], value: Option<Value>) {
    let Some((last, parents)) = path.split_last() else {
        if let Some(value) = value {
            *v = value;
        }
        return;
    };
    let mut node = v;
    for k in parents {
        if !node.is_object() {
            *node = Value::Object(Map::new());
        }
        let Value::Object(m) = node else { return };
        node = m.entry(k.clone()).or_insert(Value::Object(Map::new()));
    }
    if !node.is_object() {
        *node = Value::Object(Map::new());
    }
    let Value::Object(m) = node else { return };
    match value {
        Some(value) => {
            m.insert(last.clone(), value);
        }
        None => {
            m.shift_remove(last);
        }
    }
}

/// Undoes the change from `before` to `after` in `current`, a document that may have changed since: each place the
/// change touched goes back to what it was, if it still holds what the change left there. The places changed since
/// are conflicts, named by their paths (`style.radius`), and nothing is undone.
pub fn revert(before: &Value, after: &Value, current: &Value) -> Result<Value, Vec<String>> {
    let mut changes = Diff::new();
    diff(Some(before), Some(after), &mut Vec::new(), &mut changes);
    let conflicts: Vec<String> = changes.iter().filter(|(path, _, a)| get(current, path) != a.as_ref()).map(|(path, ..)| path.join(".")).collect();
    if !conflicts.is_empty() {
        return Err(conflicts);
    }
    let mut out = current.clone();
    for (path, b, _) in changes {
        set(&mut out, &path, b);
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn a_merge_patch_merges_replaces_and_removes() {
        let mut doc = json!({ "a": 1, "b": { "c": 2, "d": 3 }, "e": [1, 2] });
        merge(&mut doc, &json!({ "a": null, "b": { "c": 20, "x": { "y": true } }, "e": [3], "f": "new" }));
        assert_eq!(doc, json!({ "b": { "c": 20, "d": 3, "x": { "y": true } }, "e": [3], "f": "new" }));
        let keys: Vec<&String> = doc.as_object().unwrap().keys().collect();
        assert_eq!(keys, ["b", "e", "f"], "the keys keep their order");
    }

    #[test]
    fn an_undo_keeps_what_changed_elsewhere_since() {
        let before = json!({ "theme": "dark", "style": { "radius": 8 } });
        let after = json!({ "theme": "light", "style": {} });
        // the person changed another key since
        let current = json!({ "theme": "light", "font_scale": 112, "style": {} });
        assert_eq!(revert(&before, &after, &current).unwrap(), json!({ "theme": "dark", "font_scale": 112, "style": { "radius": 8 } }));
        // ... or the same one
        let current = json!({ "theme": "black", "style": {} });
        assert_eq!(revert(&before, &after, &current), Err(vec!["theme".to_string()]));
    }
}
