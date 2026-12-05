# Third-party notices

The Dart code of this template (`lib/`, `test/`) is written for Bodyshell. The platform folders (`windows/`,
`linux/`, `macos/`, `web/`), `analysis_options.yaml` and `.metadata` were written by `flutter create` from Flutter's
app template, then given the app's name and icon; their licence is Flutter's. The app builds on the following, which
`flutter pub get` fetches and `flutter build` puts in the app. Their licences apply to those files.

| Part | Source | Licence | Copyright |
| --- | --- | --- | --- |
| Flutter: framework, engine, `flutter_localizations`, the app template of `flutter create` | https://github.com/flutter/flutter | BSD-3-Clause | Copyright 2014 The Flutter Authors |
| Dart SDK | https://github.com/dart-lang/sdk | BSD-3-Clause | Copyright 2012, the Dart project authors |
| `intl` | https://pub.dev/packages/intl | BSD-3-Clause | Copyright 2013, the Dart project authors |
| `web` | https://pub.dev/packages/web | BSD-3-Clause | Copyright 2023, the Dart project authors |
| `characters` | https://pub.dev/packages/characters | BSD-3-Clause | Copyright 2019, the Dart project authors |
| `collection` | https://pub.dev/packages/collection | BSD-3-Clause | Copyright 2015, the Dart project authors |
| `meta` | https://pub.dev/packages/meta | BSD-3-Clause | Copyright 2016, the Dart project authors |
| `path` | https://pub.dev/packages/path | BSD-3-Clause | Copyright 2014, the Dart project authors |
| `vector_math` | https://pub.dev/packages/vector_math | BSD-3-Clause, parts under the zlib licence | Copyright 2015, Google Inc.; Copyright (C) 2013 Andrew Magill |
| `material_color_utilities` | https://pub.dev/packages/material_color_utilities | Apache-2.0 | Copyright Google LLC |
| `clock` | https://pub.dev/packages/clock | Apache-2.0 | Copyright the Dart project authors |
| `cupertino_icons`, the icons of Flutter's macOS text menus, shipped with the app | https://pub.dev/packages/cupertino_icons | MIT | Copyright (c) 2016 Vladimir Kharlampidi |
| Material Icons, the font of the icons, shipped with the app | https://github.com/google/material-design-icons | Apache-2.0 at its source; the copy Flutter ships carries the text of CC BY 4.0 (`bin/cache/artifacts/material_fonts/materialicons_license.txt` in the Flutter SDK) | Copyright Google LLC |

Used to check and test only, never shipped: `flutter_lints` and `lints` (BSD-3-Clause), `flutter_test` and the
packages it brings (BSD-3-Clause, and Apache-2.0 for `fake_async`).

Flutter's engine holds many libraries of its own (Skia, ICU, HarfBuzz, FreeType, libpng, zlib and others).
`flutter build` gathers the licence of everything the app ships into the app itself, and the About page shows them
("Show the licences"): that list is the complete one for a given build.

The web build fetches CanvasKit (Skia for the browser, BSD-3-Clause) and the Roboto font (Apache-2.0) from Google's
servers when the page opens; they are not in this folder.

The "B" icon is Bodyshell's own, under the licence of this template (`LICENSE`).
