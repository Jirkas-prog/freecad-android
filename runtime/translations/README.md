# FreeCAD Czech catalogs

These are **unmodified** translation sources from [FreeCAD 1.1.3](https://github.com/FreeCAD/FreeCAD/tree/145529fe741292ff0b3977a01195bf0247425794),
commit `145529fe741292ff0b3977a01195bf0247425794`. The upstream copyright and
licensing notices in `LICENSE.FreeCAD.txt` apply. Translations belong to the
FreeCAD contributors; this Android host does not claim authorship.

The pinned WebAssembly engine omits several C++ workbench catalogs, including the
main FreeCAD interface. These 27 Czech catalogs supply its existing translations
without modifying the engine or translating document data. English uses the
original source strings. Missing upstream translations retain their English text.

`manifest.json` records each original source path and the SHA-256 hashes of the
source `.ts` and compiled `.qm` files. The original sources are retained in `src/`.
The packaged `cs/` catalogs were built with **Qt lrelease 6.8.3**, using its default
options. Normal APK builds verify the compiled hashes and need no Qt installation.

To reproduce and verify every catalog, put Qt's runtime libraries on your PATH and
run from the repository root:

```sh
python tools/build_translations.py /path/to/Qt/bin/lrelease
```

This compiles into `build/translations/` and checks exact byte identity. It never
changes the pinned sources or approved catalogs.
