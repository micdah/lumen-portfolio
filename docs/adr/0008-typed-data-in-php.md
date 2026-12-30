# 0008 — Typed data in PHP

## Context

WordPress hands over most data as arrays: block attributes, post meta, options, REST parameters and database rows. PHP doesn't check what an array holds. A misspelled key, a missing one or a value of the wrong type causes a warning at most; it shows up later as wrong behaviour, far from its cause.

Comments can describe an array's fields for PHPStan (ADR 0004), but only the linter reads them. They promise nothing about data that arrives while the plugin runs. The minimum PHP has enums and readonly properties (ADR 0001), which PHP itself enforces.

## Decision

- **Data with named fields is an object of its own class, never an array.** This holds for parameters, return values and properties, private ones included. The test: if the code writes a key by name, that key is a field.
- **Arrays with named fields exist only at the edges,** where WordPress hands them over or asks for them: hooks, stored data, function arguments, the REST API and data for scripts. Incoming data becomes an object before anything else uses it, and an object becomes an array as the last step.
- **Each stored or sent form is converted in one place.** A data class converts itself when the form holds only its own fields. A form that combines more than that, such as a post or a REST response, is converted by the class that stores or sends it.
- **A data object is always valid and never changes.** No code path can create an invalid one. Saved data that is invalid is corrected or ignored during conversion and never causes an error (ADR 0001, ADR 0007).
- **A value from a fixed set is an enum, not a string.** Names that WordPress or other plugins can add to, such as post types and statuses, stay strings.
- **Lists and maps may be arrays** when every element has the same type, and the keys are positions or values to look up, not field names. The element type is documented, and PHPStan checks it.

## Alternatives considered

- **Array shapes in comments, checked by PHPStan.** No extra classes, but nothing holds at run time, and the same shape gets described in several places.
- **A class for every list and map.** The element type would hold at run time, but PHP has no generics, so each element type needs its own class, for little gain over a list that PHPStan checks.
- **A data-mapping library.** Less conversion code, but one more dependency to ship in the plugin, for a handful of small types.

## Consequences

- More small classes, and conversion code at each edge.
- A change to a stored or sent form touches one class.
- PHPStan can't tell a map from a record, so reviews have to catch an array used as one.
- WordPress functions that return arrays need a conversion before their result is used.
