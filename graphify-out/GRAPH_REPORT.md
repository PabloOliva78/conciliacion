# Graph Report - js  (2026-12-18)

## Corpus Check
- 64 files · ~68,862 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 999 nodes · 1808 edges · 56 communities (41 shown, 15 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 68 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- 10w-cbam.js
- 10v2-plazos.js
- 10-cuentas.js
- 10v-registros.js
- 10m-intrastat.js
- 10p-formularios.js
- 04-cargas.js
- 07-modelos.js
- 10g-nuevos.js
- 05b-linea.js
- 10h-concfiscal.js
- 10j-contables.js
- 10u-laboral.js
- 11-pantalla.js
- 10t-inicio.js
- 10v3-concil.js
- 10c-tareas.js
- 10f-pdfimportes.js
- 03-utiles.js
- 09-sii.js
- 10s-estados.js
- 05-calculo.js
- 10e-pdftexto.js
- 10k-analisis.js
- 10d2-carpeta.js
- 10d-pdfs.js
- 02-almacen.js
- 10i-terceros.js
- 10m2-corrcg.js
- 10x-certificados.js
- 10x-sociedades.js
- 12-celdas.js
- 00s-acceso-ui.js
- 01-codigos.js
- 10m3-extractos-xlsx.js
- 10r-efdatos.js
- 10l-anuales.js
- 08b-filtros.js
- 10o-codigos.js
- 10z2-cuentas-impuestos.js
- 01b-paises.js
- 10w-navegar.js
- 10z-descuadre-sii.js
- 00-seguridad.js
- 00c-logos-collage.js
- 02b-copia.js
- 02c-progreso.js
- 03b-acciones.js
- 03c-tabla.js
- 03d-celdas.js
- 11a-posicion.js

## God Nodes (most connected - your core abstractions)
1. `vInicio()` - 17 edges
2. `cbCalculo()` - 17 edges
3. `cbImportaciones()` - 16 edges
4. `plObl()` - 13 edges
5. `vIntraConc()` - 12 edges
6. `cbEmiDua()` - 12 edges
7. `vCas()` - 11 edges
8. `vIntra()` - 11 edges
9. `vF202()` - 11 edges
10. `vF583()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `vIvaDif()` --indirect_call--> `esc()`  [INFERRED]
  10v3-concil.js → 03-utiles.js
- `calc583()` --indirect_call--> `ngR()`  [INFERRED]
  10p-formularios.js → 03-utiles.js
- `vIVA()` --indirect_call--> `inP()`  [INFERRED]
  06-iva.js → 05-calculo.js
- `vRet()` --indirect_call--> `inP()`  [INFERRED]
  06-iva.js → 05-calculo.js
- `vModelos()` --indirect_call--> `inP()`  [INFERRED]
  07-modelos.js → 05-calculo.js

## Import Cycles
- None detected.

## Communities (56 total, 15 thin omitted)

### Community 0 - "10w-cbam.js"
Cohesion: 0.06
Nodes (69): CB_ALTA, CB_BENCH, CB_CAMPOS, CB_CAT, CB_CTCOLS, CB_DCOLS, CB_EMCOLS, CB_FACTOR0 (+61 more)

### Community 1 - "10v2-plazos.js"
Cohesion: 0.07
Nodes (59): OBL_AREAS, OBL_EST, oblCalEstandar(), oblConDatos(), oblGuardar(), oblId(), oblVencida(), PL_C (+51 more)

### Community 2 - "10-cuentas.js"
Cohesion: 0.06
Nodes (50): inP(), ACRE, AM_N, anioSig(), aplicarISP(), cfgNew(), cfgOf(), CONTRA (+42 more)

### Community 3 - "10v-registros.js"
Cohesion: 0.06
Nodes (41): cenOf(), centrosCard(), codCentro(), NOM_ALIAS, NOM_ANUAL, NOM_CC, NOM_HOJA, nomAsiento() (+33 more)

### Community 4 - "10m-intrastat.js"
Cohesion: 0.10
Nodes (42): A22_CAMPOS, A22_CFG0, a22Calc(), a22Cargar(), a22Csv(), a22D(), a22F(), a22Iso() (+34 more)

### Community 5 - "10p-formularios.js"
Cohesion: 0.10
Nodes (43): AUT_V, borrador232(), calc202(), calc232(), calc349(), calc583(), calc592(), casaCta583() (+35 more)

### Community 6 - "04-cargas.js"
Cohesion: 0.08
Nodes (41): ACEPTA_R, ACEPTA_S, ajustarLibros(), ajustarMayor(), AL, cargarNominas(), claveFila(), esCta472H() (+33 more)

### Community 7 - "07-modelos.js"
Cohesion: 0.09
Nodes (41): btnLib(), CAMPO_RET, CAS, cas303(), casR(), Cifras, comp110(), CTA_L (+33 more)

### Community 8 - "10g-nuevos.js"
Cohesion: 0.10
Nodes (32): cargarCenso(), CEN_NOMBRE, CEN_PROV, cenDom(), cenFil(), cenIso(), cenKV(), cenLeer() (+24 more)

### Community 9 - "05b-linea.js"
Cohesion: 0.09
Nodes (30): casillas303(), CLASIF, CLASIF_EXEN, clasifDe(), clasifTxt(), esUE(), EXEN_OPC, exenDe() (+22 more)

### Community 10 - "10h-concfiscal.js"
Cohesion: 0.11
Nodes (33): ngR(), cDiaR(), CF202_M, cf202Datos(), cf303(), cfDia(), cfDif(), cfEstado() (+25 more)

### Community 11 - "10j-contables.js"
Cohesion: 0.15
Nodes (28): CC_C4720, CC_C4722, CC_C47221, CC_C4770, CC_LADOS, CC_TXT, ccClave(), ccConciliar() (+20 more)

### Community 12 - "10u-laboral.js"
Cohesion: 0.15
Nodes (25): FU_FECHA(), FU_ISO(), fuCargar(), fuFilas(), fuLeer(), fuLeerPdf(), fuNif(), LAB_CUENTAS (+17 more)

### Community 13 - "11-pantalla.js"
Cohesion: 0.12
Nodes (21): vIVA(), vRet(), AREA_MOD, areaDe(), AREAS, body(), CELDAS, CFG_TABS (+13 more)

### Community 14 - "10t-inicio.js"
Cohesion: 0.15
Nodes (23): ini583Toca(), INI_IMP, INI_IR, INI_OCULTAS, INI_Z, iniCalc(), iniCard(), iniFlag() (+15 more)

### Community 15 - "10v3-concil.js"
Cohesion: 0.23
Nodes (21): C3_COL, C3_FN, C3_TABS, C3_TIPOS, c3Hoy(), c3Iso(), c3N(), c3NifN() (+13 more)

### Community 16 - "10c-tareas.js"
Cohesion: 0.19
Nodes (17): TZ_CARGA, TZ_INTRASTAT, TZ_URL, tzBin(), tzCargar(), tzCif(), tzDirecto(), tzIso() (+9 more)

### Community 17 - "10f-pdfimportes.js"
Cohesion: 0.20
Nodes (15): pdf200(), pdfAplicar(), pdfCasillas(), pdfCasillasCG(), pdfClave(), pdfEn(), pdfEsNum(), pdfImportes() (+7 more)

### Community 18 - "03-utiles.js"
Cohesion: 0.15
Nodes (12): Asiento, badgeConc(), cls(), dc(), esc(), estadoConc(), fmt(), fuera() (+4 more)

### Community 19 - "09-sii.js"
Cohesion: 0.22
Nodes (16): cruzar(), dsc(), espejoNS(), libroInv(), libroKey(), normF(), parseSII(), pct() (+8 more)

### Community 20 - "10s-estados.js"
Cohesion: 0.33
Nodes (17): efCarga(), efCtx(), efEstados(), efFila(), efG(), efLeerHoja(), efLineas(), efN() (+9 more)

### Community 21 - "05-calculo.js"
Cohesion: 0.15
Nodes (9): enPeriodo(), libroPer(), LP_C, meses(), MESES_C, nomP(), ORD, perK() (+1 more)

### Community 22 - "10e-pdftexto.js"
Cohesion: 0.26
Nodes (15): pdfAnchos(), pdfCMap(), pdfDict(), pdfInflar(), pdfItems(), pdfL1(), pdfLineas(), pdfLineasDe() (+7 more)

### Community 23 - "10k-analisis.js"
Cohesion: 0.23
Nodes (15): AN_MODS, anCausa(), anFilas(), EX_MODS(), exAbrir(), exCerrar(), exClave(), exDossier() (+7 more)

### Community 24 - "10d2-carpeta.js"
Cohesion: 0.24
Nodes (10): PdfCarpeta, pdfEsDeclaracion(), pdfMesNombre(), pdfNomEmp(), pdfNorm(), pdfPerNombre(), pdfRecolocar(), pdfSospechoso() (+2 more)

### Community 25 - "10d-pdfs.js"
Cohesion: 0.24
Nodes (12): cargarPdfs(), PDF_MODELOS, pdfAnalizar(), pdfDetectar(), pdfEtiqPer(), pdfImpCelda(), pdfMB(), pdfModeloDe() (+4 more)

### Community 26 - "02-almacen.js"
Cohesion: 0.26
Nodes (12): Almacen, db, dbVacia(), demoraGuardar(), guardarYa(), HINT_SET, horaGuardado(), marcaGuardado() (+4 more)

### Community 27 - "10i-terceros.js"
Cohesion: 0.26
Nodes (12): VIES_ESPERAS, VIES_PAISES, viesComprobar(), viesConsultar(), viesEstado(), viesEsUE(), viesFIso(), viesLimpiar() (+4 more)

### Community 28 - "10m2-corrcg.js"
Cohesion: 0.30
Nodes (10): corrAs(), corrBoton(), corrClave(), corrEnAlcance(), corrFirma(), corrImportar(), corrIntra(), corrLibro() (+2 more)

### Community 29 - "10x-certificados.js"
Cohesion: 0.32
Nodes (11): CERT_MES, certBajar(), certCargarJs(), certEjDividendo(), certLim(), certLineas(), certPagador(), certPdf() (+3 more)

### Community 30 - "10x-sociedades.js"
Cohesion: 0.38
Nodes (11): calc200IS(), IS_FJ(), isEj(), isInp(), isMan(), isPres(), isPres202(), isRetMayor() (+3 more)

### Community 31 - "12-celdas.js"
Cohesion: 0.26
Nodes (7): diferirRender(), editarLibro(), editarMayor(), editarNomGest(), selCelda(), trasCelda(), txtMayor()

### Community 32 - "00s-acceso-ui.js"
Cohesion: 0.29
Nodes (8): abrirCopia(), aviso(), avisoLectura(), colocarLogos(), overlay(), pedirAdopcion(), pintarLogin(), sinCripto()

### Community 33 - "01-codigos.js"
Cohesion: 0.20
Nodes (7): CLASES_COD, CODES, CodigoImp, EQUIV_COD, Fam, GR, RETG

### Community 34 - "10m3-extractos-xlsx.js"
Cohesion: 0.38
Nodes (9): extractosXlsx(), librosXlsx(), libroUnoXlsx(), nominasXlsx(), siiRecibidasXlsx(), siiUnoXlsx(), siiXlsx(), tablaXlsx() (+1 more)

### Community 35 - "10r-efdatos.js"
Cohesion: 0.20
Nodes (8): EF_BAL, EF_FALLBACK_ACR, EF_FALLBACK_DEU, EF_FALLBACK_PYG, EF_ND, EF_PYG, PGC_GR, PGC_SUB

### Community 36 - "10l-anuales.js"
Cohesion: 0.36
Nodes (8): RA, RA_INM, raDatos(), raFilas(), raInmueble(), raNorm(), raPresentado(), vAnual()

### Community 37 - "08b-filtros.js"
Cohesion: 0.52
Nodes (6): COL_ES, filtroClave(), filtroLimpiar(), filtroOpciones(), filtroPasa(), filtroV()

### Community 38 - "10o-codigos.js"
Cohesion: 0.43
Nodes (6): aplicarCodigos(), CODES_BASE, compCodigos(), tiDef(), TIPOS_IMP, vCodigos()

### Community 39 - "10z2-cuentas-impuestos.js"
Cohesion: 0.52
Nodes (6): CI_DIG(), CI_MOD, ciCalc(), ciImporte(), ciTipo(), vCuentasImp()

### Community 40 - "01b-paises.js"
Cohesion: 0.40
Nodes (3): ISO3_A_ISO2, NOMBRE_PAIS, UE

## Knowledge Gaps
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `inP()` connect `10-cuentas.js` to `07-modelos.js`, `05b-linea.js`, `11-pantalla.js`, `09-sii.js`, `05-calculo.js`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Should `10w-cbam.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06430745814307458 - nodes in this community are weakly interconnected._
- **Why does `vModelos()` connect `07-modelos.js` to `10-cuentas.js`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Should `10v2-plazos.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06949152542372881 - nodes in this community are weakly interconnected._
- **Why does `vLibro()` connect `05b-linea.js` to `10-cuentas.js`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Should `10-cuentas.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06359189378057302 - nodes in this community are weakly interconnected._
- **Should `10v-registros.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06475485661424607 - nodes in this community are weakly interconnected._