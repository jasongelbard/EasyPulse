"use strict";
var _a, _b;
const { useState, useRef, useEffect } = React;
const { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid, Legend, ReferenceLine, ComposedChart, LabelList } = Recharts;
// ── COULEURS ──────────────────────────────────────────────────────────────────
const RED = "#E8001C", RED2 = "#FF1A35", WHITE = "#FFFFFF";
const GRADES = {
    A: { bg: "#ECFDF5", color: "#059669", dot: "#10B981", label: "Parfait état" },
    B: { bg: "#EFF6FF", color: "#2563EB", dot: "#3B82F6", label: "Bon état" },
    C: { bg: "#FFFBEB", color: "#D97706", dot: "#F59E0B", label: "État correct" },
    D: { bg: "#FEF2F2", color: "#DC2626", dot: "#EF4444", label: "Non fonctionnel" }, // corrigé 02/07 : vrai libellé étiquette EasyCash (était "À reconditionner")
};
const BRAND_C = { APPLE: "#1D1D1F", SAMSUNG: "#1428A0", XIAOMI: "#FF6900", OPPO: "#1C1C1C", MOTOROLA: "#5C2D91", GOOGLE: "#4285F4", HONOR: "#C8102E", HUAWEI: "#CF0A2C", AUTRE: "#888" };
const CHART_COLORS = ["#E8001C", "#1428A0", "#FF6900", "#4285F4", "#5C2D91", "#CF0A2C", "#C8102E", "#1C1C1C", "#888888"];
// Date de la dernière modification apportée au code/à l'affichage de l'application (à mettre à jour manuellement
// à chaque changement, sur le même principe que les dates ajoutées en commentaire ailleurs dans ce fichier).
// Affichée en pied de page de TOUS les onglets sauf Fournisseurs et Achats prioritaires (qui ont chacun leur
// propre date, cf. DERNIERE_MAJ_FOURNISSEURS et DERNIERE_MAJ_PRIORITES ci-dessous), ce n'est pas la date des
// données (cf. sections Ventes/Stock pour ça).
const DERNIERE_MAJ_APP = "08/07/2026";
// Date de la dernière mise à jour spécifique à l'onglet Fournisseurs (ciblage stock 3 fournisseurs, etc.),
// distincte de DERNIERE_MAJ_APP ci-dessus (demande manager 10/07 : "pour fournisseurs la date de la dernière
// maj que tu as fais"). À mettre à jour manuellement à chaque changement touchant spécifiquement cet onglet.
const DERNIERE_MAJ_FOURNISSEURS = "10/07/2026";
// Date de repli pour l'onglet Achats prioritaires (demande manager 10/07 : "le 10 doit être affiché sur achats
// prioritaires, et le reste au 08 de la dernière actualisation"), utilisée UNIQUEMENT tant que LBC_DERNIERE_MAJ
// vaut null (aucun scan Leboncoin réel encore déployé sur le site en ligne). Dès que le scan automatique aura
// tourné avec de vraies données, LBC_DERNIERE_MAJ prend le relais et cette constante n'est plus affichée.
// À mettre à jour manuellement à chaque changement touchant spécifiquement cet onglet, comme pour Fournisseurs.
const DERNIERE_MAJ_PRIORITES = "10/07/2026";
// ── STOCK RÉEL — 124 articles (08/07/2026) · scores rentabilité · durées en rayon
// ⚠️ 02/07 : rebuild complet à partir des vrais exports EasyCash (Liste_des_produits_en_stock,
// Liste_des_produits_vendus, Liste_des_retours, Recapitulatif — période 10/12/2025 → 01/07/2026).
// ✅ 03/07 : prixVente CORRIGÉ avec les vrais prix de vente magasin — Liste_prix_de_vente_TLCE
// (colonne "PUV TTC", export du 03/07/2026) donne le prix réellement affiché en boutique pour 131/136
// articles ; les 5 restants (sortis de cet export entre le 01/07 et le 03/07) reprennent la moyenne réelle
// de leurs ventes comparables dans le Journal des ventes détaillé. Remplace l'ancienne formule ESTIMÉE
// (grille de marge par grade A:40,9%/B:35%/C:23,5%/D:7,1%) qui gonflait artificiellement certains prix
// (ex. iPhone 17 Pro Max : 1692€ estimé vs 1249,99€ réellement affiché). margeEur/margePct recalculés sur
// ces vrais prix ; score rentabilité recalculé avec la même pondération qu'avant (régression sur les 136
// anciens scores : score ≈ 2,52 + 0,102×margePct + 0,0067×margeEur − 0,0127×jours, borné 0–10). 1 grade
// corrigé au passage (iPhone 15 Pro Titane Naturel 128 Go, gc 197605160900 : A→D, conforme à l'export du 03/07).
// ✅ 06/07 : mise à jour avec les documents du 02 au 05/07 (nouvelle photo de stock, achats, ventes, retours) —
// 14 téléphones vendus retirés (→ HISTORIQUE_VENDUS), 7 nouveaux achats ajoutés (→ STOCK_BASE), 1 retour resté
// en stock (gc 197605160900, caméra tachée/floue, déjà présent avant). Stock : 136 → 129 articles.
// ✅ 08/07 : mise à jour avec "Liste de stock et prix vente du 10 decembre au 07 Juillet" (photo du 08/07 à
// 11:45, 124 articles). Extraction vérifiée : somme des prix d'achat = 19 834,68€ et somme des PUV TTC =
// 30 811,28€, identiques aux totaux imprimés sur le document source. dateAchat recalculé pour chaque article
// à partir du gencode (format 1976MMJJ = 2026, 1975MMJJ = 2025), jours/score recalculés en conséquence
// (snapshot au 08/07/2026). PRIX RECONCILIÉS avec "Accélération du 08 Juillet" : pour les 20 articles où ce
// document indique un "PV MODIFIÉ" (prix déjà baissé), c'est CE prix qui est utilisé ici, pas le PUV TTC de
// la photo de stock (qui n'était pas encore à jour au moment de l'export, écart de prix constaté sur ces 20
// articles). Voir aussi ACCELERATION_DATA plus bas pour le détail complet (déjà accéléré / à accélérer).
// ⚠️ Anomalies constatées (non corrigées, juste signalées) : gc 197601065289 a une marge NÉGATIVE (-82,51€,
// prix de vente 337,49€ < prix d'achat 420€) ; gc 197603205664 a une marge NULLE (prix de vente = prix
// d'achat = 70€, écran/arrière à remplacer d'après le commentaire terrain). Léger écart de comptage (124 ici
// vs 125 sur le récapitulatif officiel du 08/07 généré 28 min plus tard) : probablement 1 vente entre les
// deux exports, écart de valeur ~320€, non recherché plus précisément.
const STOCK_BASE = [
    { ref: "OPPO RENO 7 5G JAUNE", brand: "OPPO", grade: "B", gc: "197512222556", dateAchat: "22/12/2025", jours: 198, statut: "VIEUX", prixVente: 139.99, prixAchat: 60.0, margeEur: 79.99, margePct: 57.1, score: 6.4 },
    { ref: "APPLE IPHONE SE (2020) BLANC 64 GO", brand: "APPLE", grade: "C", gc: "197512293141", dateAchat: "29/12/2025", jours: 191, statut: "VIEUX", prixVente: 99.99, prixAchat: 97.2, margeEur: 2.79, margePct: 2.8, score: 0.4 },
    { ref: "SAMSUNG GALAXY A13 NOIR 64 GO", brand: "SAMSUNG", grade: "B", gc: "197601054961", dateAchat: "05/01/2026", jours: 184, statut: "VIEUX", prixVente: 89.99, prixAchat: 60.0, margeEur: 29.99, margePct: 33.3, score: 3.8 },
    { ref: "HUAWEI P20 PRO VIOLET 128 GO", brand: "HUAWEI", grade: "B", gc: "197601055096", dateAchat: "05/01/2026", jours: 184, statut: "VIEUX", prixVente: 99.99, prixAchat: 50.0, margeEur: 49.99, margePct: 50.0, score: 5.6 },
    { ref: "SAMSUNG GALAXY A40 NOIR 64 GO", brand: "SAMSUNG", grade: "C", gc: "197601065271", dateAchat: "06/01/2026", jours: 183, statut: "VIEUX", prixVente: 79.99, prixAchat: 60.0, margeEur: 19.99, margePct: 25.0, score: 2.9 },
    { ref: "SAMSUNG GALAXY A51 NOIR PRISME CRUSH 128 GO", brand: "SAMSUNG", grade: "B", gc: "197601065274", dateAchat: "06/01/2026", jours: 183, statut: "VIEUX", prixVente: 114.99, prixAchat: 80.0, margeEur: 34.99, margePct: 30.4, score: 3.5 },
    { ref: "SAMSUNG GALAXY A50 NOIR 128 GO", brand: "SAMSUNG", grade: "A", gc: "197601065281", dateAchat: "06/01/2026", jours: 183, statut: "VIEUX", prixVente: 119.99, prixAchat: 70.0, margeEur: 49.99, margePct: 41.7, score: 4.8 },
    { ref: "APPLE IPHONE 13 PRO MAX GRAPHITE 128 GO", brand: "APPLE", grade: "D", gc: "197601065289", dateAchat: "06/01/2026", jours: 183, statut: "VIEUX", prixVente: 337.49, prixAchat: 420.0, margeEur: -82.51, margePct: -24.4, score: 0 },
    { ref: "APPLE IPHONE 13 MINI BLEU 128 GO", brand: "APPLE", grade: "B", gc: "197601065290", dateAchat: "06/01/2026", jours: 183, statut: "VIEUX", prixVente: 269.99, prixAchat: 240.0, margeEur: 29.99, margePct: 11.1, score: 1.5 },
    { ref: "APPLE IPHONE XR NOIR 128 GO", brand: "APPLE", grade: "B", gc: "197601065296", dateAchat: "06/01/2026", jours: 183, statut: "VIEUX", prixVente: 149.99, prixAchat: 125.0, margeEur: 24.99, margePct: 16.7, score: 2.1 },
    { ref: "APPLE IPHONE XR BLANC 128 GO", brand: "APPLE", grade: "B", gc: "197601065299", dateAchat: "06/01/2026", jours: 183, statut: "VIEUX", prixVente: 139.99, prixAchat: 125.0, margeEur: 14.99, margePct: 10.7, score: 1.4 },
    { ref: "APPLE IPHONE XR ROUGE 128 GO", brand: "APPLE", grade: "A", gc: "197601065300", dateAchat: "06/01/2026", jours: 183, statut: "VIEUX", prixVente: 144.99, prixAchat: 125.0, margeEur: 19.99, margePct: 13.8, score: 1.7 },
    { ref: "SAMSUNG GALAXY A50 NOIR 128 GO", brand: "SAMSUNG", grade: "C", gc: "197601065312", dateAchat: "06/01/2026", jours: 183, statut: "VIEUX", prixVente: 99.99, prixAchat: 80.0, margeEur: 19.99, margePct: 20.0, score: 2.4 },
    { ref: "SAMSUNG GALAXY A14 NOIR 64 GO", brand: "SAMSUNG", grade: "A", gc: "197601065315", dateAchat: "06/01/2026", jours: 183, statut: "VIEUX", prixVente: 109.99, prixAchat: 80.0, margeEur: 29.99, margePct: 27.3, score: 3.2 },
    { ref: "APPLE IPHONE 12 PRO GRAPHITE 128 GO", brand: "APPLE", grade: "B", gc: "197601065320", dateAchat: "06/01/2026", jours: 183, statut: "VIEUX", prixVente: 264.99, prixAchat: 200.0, margeEur: 64.99, margePct: 24.5, score: 3.1 },
    { ref: "APPLE IPHONE XR NOIR 64 GO", brand: "APPLE", grade: "A", gc: "197601065322", dateAchat: "06/01/2026", jours: 183, statut: "VIEUX", prixVente: 129.99, prixAchat: 100.0, margeEur: 29.99, margePct: 23.1, score: 2.8 },
    { ref: "GOOGLE PIXEL 7 PRO GRIS 128 GO", brand: "GOOGLE", grade: "D", gc: "197601095983", dateAchat: "09/01/2026", jours: 180, statut: "VIEUX", prixVente: 209.99, prixAchat: 90.0, margeEur: 119.99, margePct: 57.1, score: 6.9 },
    { ref: "OPPO FIND X3 PRO ARGENT 256 GO", brand: "OPPO", grade: "D", gc: "197601096128", dateAchat: "09/01/2026", jours: 180, statut: "VIEUX", prixVente: 209.99, prixAchat: 120.0, margeEur: 89.99, margePct: 42.9, score: 5.2 },
    { ref: "XIAOMI REDMI 12C GRIS GRAPHITE 32 GO", brand: "XIAOMI", grade: "A", gc: "197601146771", dateAchat: "14/01/2026", jours: 175, statut: "VIEUX", prixVente: 84.99, prixAchat: 48.33, margeEur: 36.66, margePct: 43.1, score: 4.9 },
    { ref: "XIAOMI REDMI 12C GRIS GRAPHITE 32 GO", brand: "XIAOMI", grade: "A", gc: "197601146772", dateAchat: "14/01/2026", jours: 175, statut: "VIEUX", prixVente: 84.99, prixAchat: 48.33, margeEur: 36.66, margePct: 43.1, score: 4.9 },
    { ref: "XIAOMI REDMI 12C GRIS GRAPHITE 32 GO", brand: "XIAOMI", grade: "A", gc: "197601146775", dateAchat: "14/01/2026", jours: 175, statut: "VIEUX", prixVente: 84.99, prixAchat: 48.33, margeEur: 36.66, margePct: 43.1, score: 4.9 },
    { ref: "APPLE IPHONE 11 NOIR 64 GO", brand: "APPLE", grade: "D", gc: "197601157507", dateAchat: "15/01/2026", jours: 174, statut: "VIEUX", prixVente: 189.99, prixAchat: 70.0, margeEur: 119.99, margePct: 63.2, score: 7.6 },
    { ref: "APPLE IPHONE 11 PRO ARGENT 64 GO", brand: "APPLE", grade: "A", gc: "197601177767", dateAchat: "17/01/2026", jours: 172, statut: "VIEUX", prixVente: 189.99, prixAchat: 100.0, margeEur: 89.99, margePct: 47.4, score: 5.8 },
    { ref: "APPLE IPHONE 14 MAUVE 128 GO", brand: "APPLE", grade: "D", gc: "197601208353", dateAchat: "20/01/2026", jours: 169, statut: "VIEUX", prixVente: 404.99, prixAchat: 250.0, margeEur: 154.99, margePct: 38.3, score: 5.3 },
    { ref: "APPLE IPHONE 11 NOIR 64 GO", brand: "APPLE", grade: "A", gc: "197601218636", dateAchat: "21/01/2026", jours: 168, statut: "VIEUX", prixVente: 159.99, prixAchat: 100.0, margeEur: 59.99, margePct: 37.5, score: 4.6 },
    { ref: "APPLE IPHONE XR NOIR 64 GO", brand: "APPLE", grade: "B", gc: "197601228656", dateAchat: "22/01/2026", jours: 167, statut: "VIEUX", prixVente: 124.99, prixAchat: 70.0, margeEur: 54.99, margePct: 44.0, score: 5.3 },
    { ref: "MOTOROLA MOTO G84 5G BLEU NUIT 256 GO", brand: "MOTOROLA", grade: "D", gc: "197601238811", dateAchat: "23/01/2026", jours: 166, statut: "VIEUX", prixVente: 129.99, prixAchat: 20.0, margeEur: 109.99, margePct: 84.6, score: 9.8 },
    { ref: "APPLE IPHONE SE (2020) NOIR 128 GO", brand: "APPLE", grade: "C", gc: "197601249173", dateAchat: "24/01/2026", jours: 165, statut: "VIEUX", prixVente: 119.99, prixAchat: 30.0, margeEur: 89.99, margePct: 75.0, score: 8.7 },
    { ref: "XIAOMI MI 10T LITE 5G GRIS PERLE 128 GO", brand: "XIAOMI", grade: "D", gc: "197601279582", dateAchat: "27/01/2026", jours: 162, statut: "VIEUX", prixVente: 104.99, prixAchat: 40.0, margeEur: 64.99, margePct: 61.9, score: 7.2 },
    { ref: "OPPO RENO 2 Z NOIR 128 GO", brand: "OPPO", grade: "D", gc: "197601299868", dateAchat: "29/01/2026", jours: 160, statut: "VIEUX", prixVente: 94.99, prixAchat: 50.0, margeEur: 44.99, margePct: 47.4, score: 5.6 },
    { ref: "SAMSUNG GALAXY A12 NOIR 64 GO", brand: "SAMSUNG", grade: "A", gc: "197601309912", dateAchat: "30/01/2026", jours: 159, statut: "VIEUX", prixVente: 99.99, prixAchat: 70.0, margeEur: 29.99, margePct: 30.0, score: 3.8 },
    { ref: "APPLE IPHONE XS GRIS SIDERAL 256 GO", brand: "APPLE", grade: "B", gc: "197601310048", dateAchat: "31/01/2026", jours: 158, statut: "VIEUX", prixVente: 149.99, prixAchat: 100.0, margeEur: 49.99, margePct: 33.3, score: 4.2 },
    { ref: "SAMSUNG GALAXY A53 5G NOIR 128 GO", brand: "SAMSUNG", grade: "A", gc: "197602071285", dateAchat: "07/02/2026", jours: 151, statut: "VIEUX", prixVente: 169.99, prixAchat: 89.0, margeEur: 80.99, margePct: 47.6, score: 6.0 },
    { ref: "SAMSUNG A34 VERT 256GO", brand: "SAMSUNG", grade: "B", gc: "197602071289", dateAchat: "07/02/2026", jours: 151, statut: "VIEUX", prixVente: 179.99, prixAchat: 138.0, margeEur: 41.99, margePct: 23.3, score: 3.3 },
    { ref: "SAMSUNG GALAXY A12 NOIR 32 GO", brand: "SAMSUNG", grade: "A", gc: "197602071299", dateAchat: "07/02/2026", jours: 151, statut: "VIEUX", prixVente: 84.99, prixAchat: 65.0, margeEur: 19.99, margePct: 23.5, score: 3.1 },
    { ref: "SAMSUNG GALAXY A14 NOIR 128 GO", brand: "SAMSUNG", grade: "D", gc: "197602071301", dateAchat: "07/02/2026", jours: 151, statut: "VIEUX", prixVente: 99.99, prixAchat: 70.0, margeEur: 29.99, margePct: 30.0, score: 3.9 },
    { ref: "SAMSUNG GALAXY A06 GOLD 64 GO", brand: "SAMSUNG", grade: "B", gc: "197602071310", dateAchat: "07/02/2026", jours: 151, statut: "VIEUX", prixVente: 109.99, prixAchat: 89.0, margeEur: 20.99, margePct: 19.1, score: 2.7 },
    { ref: "SAMSUNG GALAXY A53 5G BLEU 128 GO", brand: "SAMSUNG", grade: "B", gc: "197602071311", dateAchat: "07/02/2026", jours: 151, statut: "VIEUX", prixVente: 169.99, prixAchat: 127.0, margeEur: 42.99, margePct: 25.3, score: 3.5 },
    { ref: "SAMSUNG GALAXY A53 5G NOIR 128 GO", brand: "SAMSUNG", grade: "C", gc: "197602071312", dateAchat: "07/02/2026", jours: 151, statut: "VIEUX", prixVente: 149.99, prixAchat: 110.0, margeEur: 39.99, margePct: 26.7, score: 3.6 },
    { ref: "APPLE IPHONE 11 PRO MAX VERT NUIT 256 GO", brand: "APPLE", grade: "C", gc: "197602071313", dateAchat: "07/02/2026", jours: 151, statut: "VIEUX", prixVente: 229.99, prixAchat: 170.0, margeEur: 59.99, margePct: 26.1, score: 3.7 },
    { ref: "APPLE IPHONE 8 NOIR 64 GO", brand: "APPLE", grade: "C", gc: "197602071314", dateAchat: "07/02/2026", jours: 151, statut: "VIEUX", prixVente: 89.99, prixAchat: 45.0, margeEur: 44.99, margePct: 50.0, score: 6.0 },
    { ref: "XIAOMI REDMI NOTE 7 NOIR COSMIQUE 64 GO", brand: "XIAOMI", grade: "A", gc: "197602071428", dateAchat: "07/02/2026", jours: 151, statut: "VIEUX", prixVente: 79.99, prixAchat: 40.0, margeEur: 39.99, margePct: 50.0, score: 6.0 },
    { ref: "XIAOMI REDMI NOTE 8T GRIS 64 GO", brand: "XIAOMI", grade: "B", gc: "197602071429", dateAchat: "07/02/2026", jours: 151, statut: "VIEUX", prixVente: 69.99, prixAchat: 30.0, margeEur: 39.99, margePct: 57.1, score: 6.7 },
    { ref: "OPPO A77 5G NOIR 64 GO", brand: "OPPO", grade: "A", gc: "197602071443", dateAchat: "07/02/2026", jours: 151, statut: "VIEUX", prixVente: 109.99, prixAchat: 40.0, margeEur: 69.99, margePct: 63.6, score: 7.6 },
    { ref: "APPLE IPHONE 13 BLEU 128 GO", brand: "APPLE", grade: "D", gc: "197602091471", dateAchat: "09/02/2026", jours: 149, statut: "VIEUX", prixVente: 334.99, prixAchat: 180.0, margeEur: 154.99, margePct: 46.3, score: 6.4 },
    { ref: "SAMSUNG GALAXY A51 NOIR PRISME CRUSH 128 GO", brand: "SAMSUNG", grade: "B", gc: "197602122614", dateAchat: "12/02/2026", jours: 146, statut: "VIEUX", prixVente: 109.99, prixAchat: 60.0, margeEur: 49.99, margePct: 45.4, score: 5.6 },
    { ref: "APPLE IPHONE 12 NOIR 64 GO", brand: "APPLE", grade: "C", gc: "197602132691", dateAchat: "13/02/2026", jours: 145, statut: "VIEUX", prixVente: 179.99, prixAchat: 170.0, margeEur: 9.99, margePct: 5.6, score: 1.3 },
    { ref: "APPLE IPHONE 14 MINUIT 128 GO", brand: "APPLE", grade: "A", gc: "197602162866", dateAchat: "16/02/2026", jours: 142, statut: "VIEUX", prixVente: 354.99, prixAchat: 270.0, margeEur: 84.99, margePct: 23.9, score: 3.7 },
    { ref: "APPLE IPHONE XR NOIR 64 GO", brand: "APPLE", grade: "D", gc: "197602213827", dateAchat: "21/02/2026", jours: 137, statut: "VIEUX", prixVente: 119.99, prixAchat: 20.0, margeEur: 99.99, margePct: 83.3, score: 9.9 },
    { ref: "APPLE IPHONE 13 VERT 128 GO", brand: "APPLE", grade: "C", gc: "197602213845", dateAchat: "21/02/2026", jours: 137, statut: "VIEUX", prixVente: 259.99, prixAchat: 120.0, margeEur: 139.99, margePct: 53.8, score: 7.2 },
    { ref: "SAMSUNG GALAXY A25 5G NOIR 128 GO", brand: "SAMSUNG", grade: "B", gc: "197603075048", dateAchat: "07/03/2026", jours: 123, statut: "VIEUX", prixVente: 159.99, prixAchat: 70.0, margeEur: 89.99, margePct: 56.2, score: 7.3 },
    { ref: "SAMSUNG GALAXY S24 ARGENT 128 GO PRESENTE MICRO", brand: "SAMSUNG", grade: "B", gc: "197603095093", dateAchat: "09/03/2026", jours: 121, statut: "VIEUX", prixVente: 359.99, prixAchat: 290.0, margeEur: 69.99, margePct: 19.4, score: 3.4 },
    { ref: "APPLE IPHONE SE (2020) NOIR 64 GO", brand: "APPLE", grade: "B", gc: "197603185616", dateAchat: "18/03/2026", jours: 112, statut: "VIEUX", prixVente: 119.99, prixAchat: 25.0, margeEur: 94.99, margePct: 79.2, score: 9.8 },
    { ref: "SAMSUNG GALAXY S22 NOIR 128 GO", brand: "SAMSUNG", grade: "D", gc: "197603205663", dateAchat: "20/03/2026", jours: 110, statut: "VIEUX", prixVente: 234.99, prixAchat: 148.01, margeEur: 86.98, margePct: 37.0, score: 5.5 },
    { ref: "APPLE IPHONE 12 BLEU 128 GO", brand: "APPLE", grade: "D", gc: "197603205664", dateAchat: "20/03/2026", jours: 110, statut: "VIEUX", prixVente: 70.0, prixAchat: 70.0, margeEur: 0.0, margePct: 0.0, score: 1.1 },
    { ref: "SAMSUNG GALAXY A25 5G NOIR 128 GO", brand: "SAMSUNG", grade: "C", gc: "197603215811", dateAchat: "21/03/2026", jours: 109, statut: "VIEUX", prixVente: 139.99, prixAchat: 70.0, margeEur: 69.99, margePct: 50.0, score: 6.7 },
    { ref: "SAMSUNG GALAXY A40 BLEU 64 GO", brand: "SAMSUNG", grade: "A", gc: "197603256231", dateAchat: "25/03/2026", jours: 105, statut: "VIEUX", prixVente: 89.99, prixAchat: 45.0, margeEur: 44.99, margePct: 50.0, score: 6.6 },
    { ref: "APPLE IPHONE 13 BLEU 128 GO", brand: "APPLE", grade: "B", gc: "197603286483", dateAchat: "28/03/2026", jours: 102, statut: "VIEUX", prixVente: 279.99, prixAchat: 170.0, margeEur: 109.99, margePct: 39.3, score: 6.0 },
    { ref: "APPLE IPHONE 14 MAUVE 128 GO", brand: "APPLE", grade: "B", gc: "197604077273", dateAchat: "07/04/2026", jours: 92, statut: "VIEUX", prixVente: 359.99, prixAchat: 200.0, margeEur: 159.99, margePct: 44.4, score: 7.0 },
    { ref: "MOTOROLA MOTO G30 DARK PEARL 128 GO", brand: "MOTOROLA", grade: "B", gc: "197604087283", dateAchat: "08/04/2026", jours: 91, statut: "VIEUX", prixVente: 99.99, prixAchat: 50.0, margeEur: 49.99, margePct: 50.0, score: 6.8 },
    { ref: "APPLE IPHONE 14 PRO NOIR SIDERAL 128 GO", brand: "APPLE", grade: "C", gc: "197604107350", dateAchat: "10/04/2026", jours: 89, statut: "VIEUX", prixVente: 449.99, prixAchat: 270.0, margeEur: 179.99, margePct: 40.0, score: 6.7 },
    { ref: "SAMSUNG GALAXY S20 BLEU 128 GO", brand: "SAMSUNG", grade: "B", gc: "197604137528", dateAchat: "13/04/2026", jours: 86, statut: "VIEUX", prixVente: 169.99, prixAchat: 110.0, margeEur: 59.99, margePct: 35.3, score: 5.4 },
    { ref: "SAMSUNG GALAXY A16 BLEU NUIT 128 GO", brand: "SAMSUNG", grade: "A", gc: "197604147587", dateAchat: "14/04/2026", jours: 85, statut: "VIEUX", prixVente: 129.99, prixAchat: 65.0, margeEur: 64.99, margePct: 50.0, score: 7.0 },
    { ref: "SAMSUNG GALAXY A16 BLEU NUIT 128 GO", brand: "SAMSUNG", grade: "A", gc: "197604147588", dateAchat: "14/04/2026", jours: 85, statut: "VIEUX", prixVente: 129.99, prixAchat: 65.0, margeEur: 64.99, margePct: 50.0, score: 7.0 },
    { ref: "SAMSUNG GALAXY A17 NOIR 128 GO", brand: "SAMSUNG", grade: "A", gc: "197604147594", dateAchat: "14/04/2026", jours: 85, statut: "VIEUX", prixVente: 149.99, prixAchat: 100.0, margeEur: 49.99, margePct: 33.3, score: 5.2 },
    { ref: "HONOR 400 MIDNIGHT BLACK 512 GO", brand: "HONOR", grade: "A", gc: "197604208194", dateAchat: "20/04/2026", jours: 79, statut: "VIEUX", prixVente: 279.99, prixAchat: 190.0, margeEur: 89.99, margePct: 32.1, score: 5.4 },
    { ref: "APPLE IPHONE 15 PRO MAX TITANE NOIR 256 GO", brand: "APPLE", grade: "C", gc: "197604218249", dateAchat: "21/04/2026", jours: 78, statut: "VIEUX", prixVente: 599.99, prixAchat: 460.0, margeEur: 139.99, margePct: 23.3, score: 4.8 },
    { ref: "APPLE IPHONE XS ARGENT 64 GO", brand: "APPLE", grade: "C", gc: "197604228372", dateAchat: "22/04/2026", jours: 77, statut: "VIEUX", prixVente: 109.99, prixAchat: 65.0, margeEur: 44.99, margePct: 40.9, score: 6.0 },
    { ref: "APPLE IPHONE 14 MINUIT 128 GO", brand: "APPLE", grade: "C", gc: "197604248697", dateAchat: "24/04/2026", jours: 75, statut: "VIEUX", prixVente: 319.99, prixAchat: 220.0, margeEur: 99.99, margePct: 31.2, score: 5.4 },
    { ref: "APPLE IPHONE XR NOIR 64 GO", brand: "APPLE", grade: "A", gc: "197604248699", dateAchat: "24/04/2026", jours: 75, statut: "VIEUX", prixVente: 119.99, prixAchat: 70.0, margeEur: 49.99, margePct: 41.7, score: 6.2 },
    { ref: "APPLE IPHONE 13 ROSE 128 GO", brand: "APPLE", grade: "C", gc: "197604248700", dateAchat: "24/04/2026", jours: 75, statut: "VIEUX", prixVente: 229.99, prixAchat: 110.0, margeEur: 119.99, margePct: 52.2, score: 7.7 },
    { ref: "OPPO A15 BLEU 32 GO", brand: "OPPO", grade: "B", gc: "197604248761", dateAchat: "24/04/2026", jours: 75, statut: "VIEUX", prixVente: 69.99, prixAchat: 30.0, margeEur: 39.99, margePct: 57.1, score: 7.7 },
    { ref: "SAMSUNG GALAXY S26 PLUS NOIR 256 GO", brand: "SAMSUNG", grade: "A", gc: "197604258803", dateAchat: "25/04/2026", jours: 74, statut: "VIEUX", prixVente: 799.99, prixAchat: 700.0, margeEur: 99.99, margePct: 12.5, score: 3.5 },
    { ref: "APPLE IPHONE 14 PRO MAX NOIR SIDÉRAL 128 GO", brand: "APPLE", grade: "D", gc: "197604299149", dateAchat: "29/04/2026", jours: 70, statut: "VIEUX", prixVente: 534.99, prixAchat: 270.0, margeEur: 264.99, margePct: 49.5, score: 8.5 },
    { ref: "APPLE IPHONE 14 ROUGE 128 GO", brand: "APPLE", grade: "C", gc: "197605049414", dateAchat: "04/05/2026", jours: 65, statut: "VIEUX", prixVente: 319.99, prixAchat: 195.0, margeEur: 124.99, margePct: 39.1, score: 6.5 },
    { ref: "SAMSUNG GALAXY Z FOLD6 BLEU NUIT 256 GO", brand: "SAMSUNG", grade: "B", gc: "197605059605", dateAchat: "05/05/2026", jours: 64, statut: "VIEUX", prixVente: 699.99, prixAchat: 500.0, margeEur: 199.99, margePct: 28.6, score: 6.0 },
    { ref: "XIAOMI REDMI 13C NOIR DE MINUIT 256 GO", brand: "XIAOMI", grade: "B", gc: "197605079754", dateAchat: "07/05/2026", jours: 62, statut: "VIEUX", prixVente: 114.99, prixAchat: 50.0, margeEur: 64.99, margePct: 56.5, score: 7.9 },
    { ref: "SAMSUNG GALAXY A12 NOIR 64 GO", brand: "SAMSUNG", grade: "A", gc: "197605110150", dateAchat: "11/05/2026", jours: 58, statut: "BAISSE", prixVente: 99.99, prixAchat: 60.0, margeEur: 39.99, margePct: 40.0, score: 6.1 },
    { ref: "APPLE IPHONE 15 PRO TITANE NATUREL 128 GO", brand: "APPLE", grade: "D", gc: "197605160900", dateAchat: "16/05/2026", jours: 53, statut: "BAISSE", prixVente: 589.99, prixAchat: 480.0, margeEur: 109.99, margePct: 18.6, score: 4.5 },
    { ref: "SAMSUNG GALAXY A04S NOIR 64 GO", brand: "SAMSUNG", grade: "D", gc: "197605160984", dateAchat: "16/05/2026", jours: 53, statut: "BAISSE", prixVente: 79.99, prixAchat: 40.0, margeEur: 39.99, margePct: 50.0, score: 7.2 },
    { ref: "APPLE IPHONE 14 MINUIT 128 GO", brand: "APPLE", grade: "B", gc: "197605161008", dateAchat: "16/05/2026", jours: 53, statut: "BAISSE", prixVente: 359.99, prixAchat: 215.0, margeEur: 144.99, margePct: 40.3, score: 6.9 },
    { ref: "APPLE IPHONE 17 BLEU INTENSE 256 GO", brand: "APPLE", grade: "A", gc: "197605161011", dateAchat: "16/05/2026", jours: 53, statut: "BAISSE", prixVente: 839.99, prixAchat: 700.0, margeEur: 139.99, margePct: 16.7, score: 4.5 },
    { ref: "SAMSUNG GALAXY Z FOLD5 NOIR 1000 GO", brand: "SAMSUNG", grade: "C", gc: "197605181221", dateAchat: "18/05/2026", jours: 51, statut: "BAISSE", prixVente: 599.99, prixAchat: 400.0, margeEur: 199.99, margePct: 33.3, score: 6.6 },
    { ref: "SAMSUNG GALAXY S23 ULTRA VERT 512 GO", brand: "SAMSUNG", grade: "A", gc: "197605231571", dateAchat: "23/05/2026", jours: 46, statut: "BAISSE", prixVente: 489.99, prixAchat: 280.0, margeEur: 209.99, margePct: 42.9, score: 7.7 },
    { ref: "APPLE IPHONE 11 VERT 64 GO", brand: "APPLE", grade: "B", gc: "197605292369", dateAchat: "29/05/2026", jours: 40, statut: "BAISSE", prixVente: 149.99, prixAchat: 45.0, margeEur: 104.99, margePct: 70.0, score: 9.9 },
    { ref: "APPLE IPHONE 14 BLEU 128 GO", brand: "APPLE", grade: "B", gc: "197606047197", dateAchat: "04/06/2026", jours: 34, statut: "BAISSE", prixVente: 354.99, prixAchat: 270.0, margeEur: 84.99, margePct: 23.9, score: 5.1 },
    { ref: "SAMSUNG GALAXY XCOVER 5 NOIR 64 GO", brand: "SAMSUNG", grade: "C", gc: "197606057249", dateAchat: "05/06/2026", jours: 33, statut: "BAISSE", prixVente: 69.99, prixAchat: 42.0, margeEur: 27.99, margePct: 40.0, score: 6.4 },
    { ref: "APPLE IPHONE 13 PRO GRAPHITE 128 GO", brand: "APPLE", grade: "A", gc: "197606057250", dateAchat: "05/06/2026", jours: 33, statut: "BAISSE", prixVente: 384.99, prixAchat: 304.8, margeEur: 80.19, margePct: 20.8, score: 4.8 },
    { ref: "APPLE IPHONE SE (2020) BLANC 64 GO", brand: "APPLE", grade: "A", gc: "197606057251", dateAchat: "05/06/2026", jours: 33, statut: "BAISSE", prixVente: 119.99, prixAchat: 80.4, margeEur: 39.59, margePct: 33.0, score: 5.7 },
    { ref: "APPLE IPHONE SE (2020) NOIR 64 GO", brand: "APPLE", grade: "A", gc: "197606057252", dateAchat: "05/06/2026", jours: 33, statut: "BAISSE", prixVente: 114.99, prixAchat: 80.4, margeEur: 34.59, margePct: 30.1, score: 5.4 },
    { ref: "APPLE IPHONE SE (2020) ROUGE 64 GO", brand: "APPLE", grade: "A", gc: "197606057253", dateAchat: "05/06/2026", jours: 33, statut: "BAISSE", prixVente: 114.99, prixAchat: 80.4, margeEur: 34.59, margePct: 30.1, score: 5.4 },
    { ref: "SAMSUNG GALAXY S24 ULTRA JAUNE TITANE 512 GO", brand: "SAMSUNG", grade: "A", gc: "197606087364", dateAchat: "08/06/2026", jours: 30, statut: "BAISSE", prixVente: 674.99, prixAchat: 500.0, margeEur: 174.99, margePct: 25.9, score: 6.0 },
    { ref: "APPLE IPHONE 11 VERT 64 GO ECRAN ET BATTERIE", brand: "APPLE", grade: "B", gc: "197606087370", dateAchat: "08/06/2026", jours: 30, statut: "BAISSE", prixVente: 169.99, prixAchat: 80.0, margeEur: 89.99, margePct: 52.9, score: 8.1 },
    { ref: "APPLE IPHONE 14 PRO NOIR SIDERAL 128 GO", brand: "APPLE", grade: "C", gc: "197606087374", dateAchat: "08/06/2026", jours: 30, statut: "BAISSE", prixVente: 449.99, prixAchat: 350.0, margeEur: 99.99, margePct: 22.2, score: 5.1 },
    { ref: "MOTOROLA MOTO G15 BLEU 128 GO", brand: "MOTOROLA", grade: "C", gc: "197606097525", dateAchat: "09/06/2026", jours: 29, statut: "ANTICIPATION", prixVente: 99.99, prixAchat: 30.0, margeEur: 69.99, margePct: 70.0, score: 9.8 },
    { ref: "APPLE IPHONE 13 PRO BLEU ALPIN 128 GO", brand: "APPLE", grade: "D", gc: "197606127714", dateAchat: "12/06/2026", jours: 26, statut: "ANTICIPATION", prixVente: 394.99, prixAchat: 231.48, margeEur: 163.51, margePct: 41.4, score: 7.5 },
    { ref: "APPLE IPHONE 11 MAUVE 64 GO", brand: "APPLE", grade: "C", gc: "197606137744", dateAchat: "13/06/2026", jours: 25, statut: "ANTICIPATION", prixVente: 149.99, prixAchat: 90.0, margeEur: 59.99, margePct: 40.0, score: 6.7 },
    { ref: "SAMSUNG GALAXY S25 FE BLEU CLAIR 256 GO", brand: "SAMSUNG", grade: "A", gc: "197606137746", dateAchat: "13/06/2026", jours: 25, statut: "ANTICIPATION", prixVente: 559.99, prixAchat: 300.0, margeEur: 259.99, margePct: 46.4, score: 8.7 },
    { ref: "APPLE IPHONE 12 PRO BLEU PACIFIQUE 128 GO", brand: "APPLE", grade: "C", gc: "197606157937", dateAchat: "15/06/2026", jours: 23, statut: "ANTICIPATION", prixVente: 239.99, prixAchat: 0.0, margeEur: 239.99, margePct: 100.0, score: 10 },
    { ref: "APPLE IPHONE 13 PRO MAX BLEU ALPIN 128 GO", brand: "APPLE", grade: "D", gc: "197606157938", dateAchat: "15/06/2026", jours: 23, statut: "ANTICIPATION", prixVente: 415.0, prixAchat: 291.0, margeEur: 124.0, margePct: 29.9, score: 6.1 },
    { ref: "GOOGLE PIXEL 10A LAVANDE 128 GO", brand: "GOOGLE", grade: "A", gc: "197606178131", dateAchat: "17/06/2026", jours: 21, statut: "ANTICIPATION", prixVente: 409.99, prixAchat: 330.0, margeEur: 79.99, margePct: 19.5, score: 4.8 },
    { ref: "APPLE IPHONE 14 BLANC 128 GO", brand: "APPLE", grade: "B", gc: "197606208344", dateAchat: "20/06/2026", jours: 18, statut: "ANTICIPATION", prixVente: 354.99, prixAchat: 200.0, margeEur: 154.99, margePct: 43.7, score: 7.8 },
    { ref: "APPLE IPHONE 13 MINI ROSE 128 GO", brand: "APPLE", grade: "B", gc: "197606208417", dateAchat: "20/06/2026", jours: 18, statut: "ANTICIPATION", prixVente: 264.99, prixAchat: 120.0, margeEur: 144.99, margePct: 54.7, score: 8.8 },
    { ref: "APPLE IPHONE 15 PRO MAX TITANE NATUREL 256 GO", brand: "APPLE", grade: "B", gc: "197606208420", dateAchat: "20/06/2026", jours: 18, statut: "ANTICIPATION", prixVente: 669.99, prixAchat: 530.0, margeEur: 139.99, margePct: 20.9, score: 5.4 },
    { ref: "XIAOMI MI 10T LITE 5G BLEU AZUR 128 GO", brand: "XIAOMI", grade: "A", gc: "197606208436", dateAchat: "20/06/2026", jours: 18, statut: "ANTICIPATION", prixVente: 119.99, prixAchat: 55.0, margeEur: 64.99, margePct: 54.2, score: 8.3 },
    { ref: "APPLE IPHONE 12 BLEU 128 GO", brand: "APPLE", grade: "C", gc: "197606228451", dateAchat: "22/06/2026", jours: 16, statut: "ANTICIPATION", prixVente: 209.99, prixAchat: 80.0, margeEur: 129.99, margePct: 61.9, score: 9.5 },
    { ref: "APPLE IPHONE XR NOIR 128 GO", brand: "APPLE", grade: "C", gc: "197606248635", dateAchat: "24/06/2026", jours: 14, statut: "OK", prixVente: 139.99, prixAchat: 75.0, margeEur: 64.99, margePct: 46.4, score: 7.5 },
    { ref: "APPLE IPHONE 17 PRO ARGENT 256 GO", brand: "APPLE", grade: "A", gc: "197606248656", dateAchat: "24/06/2026", jours: 14, statut: "OK", prixVente: 1249.99, prixAchat: 1000.0, margeEur: 249.99, margePct: 20.0, score: 6.1 },
    { ref: "APPLE IPHONE 11 NOIR 64 GO", brand: "APPLE", grade: "C", gc: "197606268727", dateAchat: "26/06/2026", jours: 12, statut: "OK", prixVente: 149.99, prixAchat: 80.0, margeEur: 69.99, margePct: 46.7, score: 7.6 },
    { ref: "APPLE IPHONE XS MAX GRIS SIDERAL 256 GO", brand: "APPLE", grade: "C", gc: "197606268728", dateAchat: "26/06/2026", jours: 12, statut: "OK", prixVente: 149.99, prixAchat: 60.0, margeEur: 89.99, margePct: 60.0, score: 9.1 },
    { ref: "XIAOMI REDMI NOTE 14 PRO 5G NOIR 256 GO", brand: "XIAOMI", grade: "A", gc: "197606268816", dateAchat: "26/06/2026", jours: 12, statut: "OK", prixVente: 209.99, prixAchat: 100.0, margeEur: 109.99, margePct: 52.4, score: 8.4 },
    { ref: "APPLE IPHONE 14 LUMIERE STELLAIRE 128 GO", brand: "APPLE", grade: "B", gc: "197606278883", dateAchat: "27/06/2026", jours: 11, statut: "OK", prixVente: 354.99, prixAchat: 270.0, margeEur: 84.99, margePct: 23.9, score: 5.4 },
    { ref: "APPLE IPHONE 14 BLEU 128 GO", brand: "APPLE", grade: "C", gc: "197606298905", dateAchat: "29/06/2026", jours: 9, statut: "OK", prixVente: 334.99, prixAchat: 200.0, margeEur: 134.99, margePct: 40.3, score: 7.4 },
    { ref: "APPLE IPHONE 12 VERT 128 GO", brand: "APPLE", grade: "A", gc: "197606298906", dateAchat: "29/06/2026", jours: 9, statut: "OK", prixVente: 239.99, prixAchat: 120.0, margeEur: 119.99, margePct: 50.0, score: 8.3 },
    { ref: "APPLE IPHONE 13 BLEU 128 GO", brand: "APPLE", grade: "B", gc: "197606308916", dateAchat: "30/06/2026", jours: 8, statut: "OK", prixVente: 284.99, prixAchat: 180.0, margeEur: 104.99, margePct: 36.8, score: 6.9 },
    { ref: "APPLE IPHONE 14 PLUS LUMIÈRE STELLAIRE 128 GO", brand: "APPLE", grade: "D", gc: "197607028993", dateAchat: "02/07/2026", jours: 6, statut: "OK", prixVente: 409.99, prixAchat: 100.0, margeEur: 309.99, margePct: 75.6, score: 10 },
    { ref: "SAMSUNG GALAXY A16 BLEU NUIT 128 GO", brand: "SAMSUNG", grade: "C", gc: "197607029021", dateAchat: "02/07/2026", jours: 6, statut: "OK", prixVente: 124.99, prixAchat: 70.0, margeEur: 54.99, margePct: 44.0, score: 7.3 },
    { ref: "APPLE IPHONE 13 BLEU 128 GO", brand: "APPLE", grade: "B", gc: "197607029091", dateAchat: "02/07/2026", jours: 6, statut: "OK", prixVente: 284.99, prixAchat: 200.0, margeEur: 84.99, margePct: 29.8, score: 6.1 },
    { ref: "SAMSUNG GALAXY A16 BLEU NUIT 128 GO", brand: "SAMSUNG", grade: "A", gc: "197607039092", dateAchat: "03/07/2026", jours: 5, statut: "OK", prixVente: 149.99, prixAchat: 70.0, margeEur: 79.99, margePct: 53.3, score: 8.4 },
    { ref: "SAMSUNG GALAXY S24 ULTRA GRIS TITANE 256 GO", brand: "SAMSUNG", grade: "A", gc: "197607039100", dateAchat: "03/07/2026", jours: 5, statut: "OK", prixVente: 619.99, prixAchat: 470.0, margeEur: 149.99, margePct: 24.2, score: 5.9 },
    { ref: "APPLE IPHONE 13 ROSE 128 GO", brand: "APPLE", grade: "C", gc: "197607049104", dateAchat: "04/07/2026", jours: 4, statut: "OK", prixVente: 269.99, prixAchat: 120.0, margeEur: 149.99, margePct: 55.6, score: 9.1 },
    { ref: "APPLE IPHONE 12 BLANC 128 GO", brand: "APPLE", grade: "C", gc: "197607049110", dateAchat: "04/07/2026", jours: 4, statut: "OK", prixVente: 229.99, prixAchat: 140.0, margeEur: 89.99, margePct: 39.1, score: 7.1 },
    { ref: "APPLE IPHONE 15 BLEU 128 GO", brand: "APPLE", grade: "A", gc: "197607069151", dateAchat: "06/07/2026", jours: 2, statut: "OK", prixVente: 459.99, prixAchat: 346.0, margeEur: 113.99, margePct: 24.8, score: 5.8 },
    { ref: "APPLE IPHONE 13 PRO MAX VERT ALPIN 128 GO", brand: "APPLE", grade: "B", gc: "197607079223", dateAchat: "07/07/2026", jours: 1, statut: "OK", prixVente: 424.99, prixAchat: 300.0, margeEur: 124.99, margePct: 29.4, score: 6.3 },
];
// ── SKU / N° DE SÉRIE — mapping officiel (source : Liste_des_produits_en_stock.pdf, stock au 02/07/2026)
// Corrigé 01/07 : le SKU = le gencode réel de l'article (ex: "197606248656"), pas un numéro inventé —
// c'est le seul identifiant unique réellement présent dans les documents EasyCash. Utilisé en Caisse
// rapide pour identifier un téléphone en un coup d'œil (au lieu de retaper toute la référence).
// "note" = alerte qualité réelle relevée sur l'article (état, risque de retour...) quand elle existe.
const SKU_META = {
    // 4 ajouts du 08/07 (gencodes absents du registre malgré une présence antérieure en stock/retour) :
    "197601065320": { sku: "197601065320", serial: "354991556995712", note: "" },
    "197602071301": { sku: "197602071301", serial: "350221514018207", note: "" },
    "197607069151": { sku: "197607069151", serial: "357291746711823", note: "" },
    "197607079223": { sku: "197607079223", serial: "351596247920087", note: "" },
    "197512201882": { sku: "197512201882", serial: "", note: "" },
    "197512222556": { sku: "197512222556", serial: "862765051909971|862765051909963", note: "" },
    "197512293138": { sku: "197512293138", serial: "353913108719714", note: "" },
    "197512293141": { sku: "197512293141", serial: "355598143824468", note: "" },
    "197601054961": { sku: "197601054961", serial: "354882175111718|356114325111713", note: "" },
    "197601055096": { sku: "197601055096", serial: "861197041382237", note: "" },
    "197601065264": { sku: "197601065264", serial: "862626085785664", note: "" },
    "197601065270": { sku: "197601065270", serial: "353498118199404", note: "" },
    "197601065271": { sku: "197601065271", serial: "359609107226818", note: "" },
    "197601065274": { sku: "197601065274", serial: "351017188118573", note: "" },
    "197601065281": { sku: "197601065281", serial: "354046117759196", note: "" },
    "197601065288": { sku: "197601065288", serial: "353075111211723", note: "" },
    "197601065289": { sku: "197601065289", serial: "352865678517798", note: "WANTED" },
    "197601065290": { sku: "197601065290", serial: "353186434270245", note: "" },
    "197601065296": { sku: "197601065296", serial: "358804096551455", note: "" },
    "197601065299": { sku: "197601065299", serial: "358799099629557", note: "" },
    "197601065300": { sku: "197601065300", serial: "357395094331231", note: "" },
    "197601065312": { sku: "197601065312", serial: "354423102646524", note: "" },
    "197601065315": { sku: "197601065315", serial: "359051898897459", note: "" },
    "197601065322": { sku: "197601065322", serial: "357358092324012", note: "" },
    "197601095983": { sku: "197601095983", serial: "352606941905646", note: "" },
    "197601096128": { sku: "197601096128", serial: "861742054567537", note: "" },
    "197601146771": { sku: "197601146771", serial: "862763062115860", note: "" },
    "197601146772": { sku: "197601146772", serial: "862763062007505", note: "" },
    "197601146775": { sku: "197601146775", serial: "862763062115589", note: "" },
    "197601157507": { sku: "197601157507", serial: "354003107884096", note: "" },
    "197601177767": { sku: "197601177767", serial: "352834114673151|352834114616911", note: "" },
    "197601208353": { sku: "197601208353", serial: "357181335858178", note: "" },
    "197601218636": { sku: "197601218636", serial: "357923218384750|357923218928796", note: "" },
    "197601228656": { sku: "197601228656", serial: "356828111681353|356828111680157", note: "" },
    "197601238811": { sku: "197601238811", serial: "255612581635359", note: "" },
    "197601249173": { sku: "197601249173", serial: "356483105920910|356483105868960", note: "" },
    "197601249191": { sku: "197601249191", serial: "357828280113179|357828280395297", note: "WANTED" },
    "197601279459": { sku: "197601279459", serial: "356632511429219", note: "" },
    "197601279582": { sku: "197601279582", serial: "865723050204214|865723050204222", note: "" },
    "197601299868": { sku: "197601299868", serial: "864201046715099", note: "" },
    "197601309912": { sku: "197601309912", serial: "352654704579109", note: "" },
    "197601310048": { sku: "197601310048", serial: "353169101301709", note: "" },
    "197602071285": { sku: "197602071285", serial: "352590523252512|357656753252517", note: "" },
    "197602071288": { sku: "197602071288", serial: "352623179215077|353522749215071", note: "" },
    "197602071289": { sku: "197602071289", serial: "350501380218571|359416590218579", note: "" },
    "197602071298": { sku: "197602071298", serial: "350500032301868", note: "" },
    "197602071299": { sku: "197602071299", serial: "357127780631792", note: "" },
    "197602071310": { sku: "197602071310", serial: "350234457244656", note: "" },
    "197602071311": { sku: "197602071311", serial: "352590524367103", note: "" },
    "197602071312": { sku: "197602071312", serial: "352590528743168", note: "" },
    "197602071313": { sku: "197602071313", serial: "353909100765465", note: "" },
    "197602071314": { sku: "197602071314", serial: "356088097984343", note: "" },
    "197602071428": { sku: "197602071428", serial: "861758045306470", note: "" },
    "197602071429": { sku: "197602071429", serial: "868804041448453", note: "" },
    "197602071443": { sku: "197602071443", serial: "864467061378390", note: "" },
    "197602091471": { sku: "197602091471", serial: "351063317135088|351063319039049", note: "" },
    "197602122614": { sku: "197602122614", serial: "350220430629402|358960430629405", note: "TELECOMMANDE BTE 11" },
    "197602132691": { sku: "197602132691", serial: "355044566838594", note: "" },
    "197602162866": { sku: "197602162866", serial: "350667476157617|350667476725082", note: "VITRE AVANT ET ARRIERE NEUVES" },
    "197602213827": { sku: "197602213827", serial: "356434108628950", note: "" },
    "197602213845": { sku: "197602213845", serial: "351606647711695|351606647610970", note: "" },
    "197603075048": { sku: "197603075048", serial: "350103379310384|351348619310384", note: "" },
    "197603095093": { sku: "197603095093", serial: "355680653410258|359104243410252", note: "PRESENTE MICRO RAYURE / GEL DE PROTECTION OFFERT" },
    "197603185616": { sku: "197603185616", serial: "356498104982471", note: "" },
    "197603205663": { sku: "197603205663", serial: "350330057070903|357601997070903", note: "" },
    "197603205664": { sku: "197603205664", serial: "358187613393902", note: "ECRAN +ARRIERE A REMPLACER" },
    "197603215811": { sku: "197603215811", serial: "350103372904787|351348612904787", note: "" },
    "197603236082": { sku: "197603236082", serial: "350889293278646|357435913278641", note: "" },
    "197603256231": { sku: "197603256231", serial: "355521114363233", note: "" },
    "197603266273": { sku: "197603266273", serial: "359461437756852|359461437627749", note: "" },
    "197603286483": { sku: "197603286483", serial: "359214469021798|359214468847888", note: "" },
    "197604077273": { sku: "197604077273", serial: "352051684337816", note: "" },
    "197604087283": { sku: "197604087283", serial: "350443168832234", note: "" },
    "197604107350": { sku: "197604107350", serial: "358790730486523|358790730877390", note: "" },
    "197604137528": { sku: "197604137528", serial: "350110411092961", note: "" },
    "197604147587": { sku: "197604147587", serial: "353530670969939", note: "" },
    "197604147588": { sku: "197604147588", serial: "353530672132726", note: "" },
    "197604147594": { sku: "197604147594", serial: "356116123807194", note: "" },
    "197604208194": { sku: "197604208194", serial: "862297084374874", note: "" },
    "197604218249": { sku: "197604218249", serial: "358181354925519", note: "BLACKLISTE SNAPCHAT / WANTED" },
    "197604228372": { sku: "197604228372", serial: "", note: "" },
    "197604248697": { sku: "197604248697", serial: "350058632176339", note: "" },
    "197604248699": { sku: "197604248699", serial: "357365095640427", note: "ARRIERE NON OFFICIEL" },
    "197604248700": { sku: "197604248700", serial: "351974970667656|351974970710118", note: "" },
    "197604248761": { sku: "197604248761", serial: "866612056477529", note: "" },
    "197604258774": { sku: "197604258774", serial: "353324650795724", note: "" },
    "197604258803": { sku: "197604258803", serial: "350032512572099", note: "WANTED" },
    "197604299149": { sku: "197604299149", serial: "353083967503276|353083967243907", note: "CODE DE DEVEROUILLAGE" },
    "197605029354": { sku: "197605029354", serial: "357173340091721", note: "" },
    "197605049414": { sku: "197605049414", serial: "352298634985315", note: "ECRAN GRADE C + A CHANGER ?" },
    "197605049415": { sku: "197605049415", serial: "351104343941832", note: "" },
    "197605059605": { sku: "197605059605", serial: "351451340758754", note: "" },
    "197605079754": { sku: "197605079754", serial: "866797074701545|866797074701552", note: "" },
    "197605110150": { sku: "197605110150", serial: "350396265766517|359082625766519", note: "" },
    "197605160900": { sku: "197605160900", serial: "357627948504252", note: "" },
    "197605160984": { sku: "197605160984", serial: "354048748859791", note: "ECRAN CASSER !!" },
    "197605161008": { sku: "197605161008", serial: "355554410456054", note: "" },
    "197605161011": { sku: "197605161011", serial: "357488877806014", note: "" },
    "197605181221": { sku: "197605181221", serial: "359360590111527|359958610111524", note: "" },
    "197605231571": { sku: "197605231571", serial: "354484220820664", note: "" },
    "197605292369": { sku: "197605292369", serial: "123456789123457", note: "" },
    "197606047197": { sku: "197606047197", serial: "354715688030993", note: "" },
    "197606057249": { sku: "197606057249", serial: "352419250217557", note: "" },
    "197606057250": { sku: "197606057250", serial: "352668919075950", note: "" },
    "197606057251": { sku: "197606057251", serial: "356473100860393", note: "" },
    "197606057252": { sku: "197606057252", serial: "356742116868818", note: "" },
    "197606057253": { sku: "197606057253", serial: "351010646247308", note: "" },
    "197606087364": { sku: "197606087364", serial: "352623853942673", note: "" },
    "197606087370": { sku: "197606087370", serial: "353989107111798", note: "ECRAN ET BATTERIE RECONDITIONNÉ" },
    "197606087374": { sku: "197606087374", serial: "353780674471032|353780674747340", note: "" },
    "197606087375": { sku: "197606087375", serial: "356622123397417|356622123480346", note: "" },
    "197606097525": { sku: "197606097525", serial: "355569153210518", note: "" },
    "197606127622": { sku: "197606127622", serial: "355915850871021", note: "" },
    "197606127714": { sku: "197606127714", serial: "", note: "" },
    "197606137742": { sku: "197606137742", serial: "351149512829417", note: "" },
    "197606137744": { sku: "197606137744", serial: "356570108371180", note: "" },
    "197606137746": { sku: "197606137746", serial: "353690143192038", note: "" },
    "197606157937": { sku: "197606157937", serial: "356696110512956", note: "" },
    "197606157938": { sku: "197606157938", serial: "355782151503749", note: "MADAME TROUVE QUE LE TELEPHONE CHAUFFE, ON ATTEND ET CHANGEMENT DE BATTERIE SI RETOUR" },
    "197606157940": { sku: "197606157940", serial: "353354146291533", note: "" },
    "197606157992": { sku: "197606157992", serial: "351008265617272", note: "" },
    "197606157993": { sku: "197606157993", serial: "350823005895595", note: "" },
    "197606178131": { sku: "197606178131", serial: "352482955568708", note: "" },
    "197606208344": { sku: "197606208344", serial: "358330273362409", note: "" },
    "197606208407": { sku: "197606208407", serial: "359056818800848", note: "" },
    "197606208417": { sku: "197606208417", serial: "352922182177278", note: "" },
    "197606208420": { sku: "197606208420", serial: "351182297669807", note: "" },
    "197606208436": { sku: "197606208436", serial: "863754041894013", note: "" },
    "197606228451": { sku: "197606228451", serial: "353033118838030", note: "" },
    "197606248634": { sku: "197606248634", serial: "864202070328502", note: "" },
    "197606248635": { sku: "197606248635", serial: "356457106389036", note: "" },
    "197606248656": { sku: "197606248656", serial: "352590923538692", note: "" },
    "197606268727": { sku: "197606268727", serial: "357959803593314", note: "" },
    "197606268728": { sku: "197606268728", serial: "353098100288585", note: "" },
    "197606268816": { sku: "197606268816", serial: "", note: "" },
    "197606278877": { sku: "197606278877", serial: "", note: "" },
    "197606278883": { sku: "197606278883", serial: "", note: "" },
    "197606298905": { sku: "197606298905", serial: "", note: "" },
    "197606298906": { sku: "197606298906", serial: "", note: "" },
    "197606308916": { sku: "197606308916", serial: "", note: "BATTERIE 85%" },
    "197607028993": { sku: "197607028993", serial: "355843706376609", note: "" },
    "197607029021": { sku: "197607029021", serial: "352623172194444", note: "" },
    "197607029091": { sku: "197607029091", serial: "351133758012193", note: "" },
    "197607039092": { sku: "197607039092", serial: "353530672869921", note: "" },
    "197607039100": { sku: "197607039100", serial: "352945212351076", note: "" },
    "197607049104": { sku: "197607049104", serial: "352824481338694", note: "" },
    "197607049110": { sku: "197607049110", serial: "359676573605916", note: "" },
};
// Historique des téléphones VENDUS (non présents dans la photo de stock actuelle) — reconstruit 02/07
// à partir des 452 vraies transactions TLCE (Liste_des_produits_vendus.pdf, 401 ventes) + de la liste
// dédiée des retours (Liste_des_retours.pdf, 51 retours). Permet de retrouver un SKU/gencode
// même si le téléphone n'est plus en rayon (ex: retour client qui redonne la référence, contrôle, historique).
// statut RETOURNE_AVERIFIER (19 cas) = dernière transaction connue = un retour, mais absent de la photo de
// stock du 02/07 → à vérifier physiquement, ne pas trancher automatiquement.
const HISTORIQUE_VENDUS = [
    { sku: "197512120077", gc: "197512120077", ref: "APPLE IPHONE 14 PRO MAX VIOLET INTENSE 128 GO", brand: "APPLE", dateAchat: "12/12/2025", statut: "VENDU", venduLe: "20/04/2026 17:18", prixVente: 529.99, prixAchat: 500, marge: 29.99, nRetoursHistorique: 0 },
    { sku: "197512130496", gc: "197512130496", ref: "SAMSUNG GALAXY Z13 BLANC 128 GO", brand: "SAMSUNG", dateAchat: "13/12/2025", statut: "VENDU", venduLe: "09/02/2026 16:21", prixVente: 329.99, prixAchat: 270, marge: 59.99, nRetoursHistorique: 0 },
    { sku: "197512150763", gc: "197512150763", ref: "SAMSUNG GALAXY S23 FE VERT 128 GO", brand: "SAMSUNG", dateAchat: "15/12/2025", statut: "VENDU", venduLe: "17/01/2026 15:07", prixVente: 249.99, prixAchat: 180, marge: 69.99, nRetoursHistorique: 0 },
    { sku: "197512150764", gc: "197512150764", ref: "MOTOROLA RAZR 40 ULTRA INFINITE BLACK 256 GO", brand: "MOTOROLA", dateAchat: "15/12/2025", statut: "VENDU", venduLe: "10/01/2026 14:42", prixVente: 399.99, prixAchat: 170, marge: 229.99, nRetoursHistorique: 0 },
    { sku: "197512150767", gc: "197512150767", ref: "NOTHING PHONE 2A", brand: "AUTRE", dateAchat: "15/12/2025", statut: "VENDU", venduLe: "13/04/2026 18:58", prixVente: 199.99, prixAchat: 140, marge: 59.99, nRetoursHistorique: 0 },
    { sku: "197512150768", gc: "197512150768", ref: "APPLE IPHONE 15 PRO MAX TITANE NOIR 256 GO", brand: "APPLE", dateAchat: "15/12/2025", statut: "VENDU", venduLe: "12/03/2026 17:51", prixVente: 699.99, prixAchat: 590, marge: 109.99, nRetoursHistorique: 0 },
    { sku: "197512150795", gc: "197512150795", ref: "SAMSUNG GALAXY Z FLIP4 NOIR 128 GO", brand: "SAMSUNG", dateAchat: "15/12/2025", statut: "RETOURNE_AVERIFIER", venduLe: null, prixVente: null, prixAchat: 150, marge: null, nRetoursHistorique: 2 },
    { sku: "197512161059", gc: "197512161059", ref: "APPLE IPHONE 13 MINUIT 128 GO", brand: "APPLE", dateAchat: "16/12/2025", statut: "VENDU", venduLe: "10/06/2026 16:49", prixVente: 194.99, prixAchat: 175, marge: 19.99, nRetoursHistorique: 1 },
    { sku: "197512171230", gc: "197512171230", ref: "APPLE IPHONE 11 VERT 128 GO", brand: "APPLE", dateAchat: "17/12/2025", statut: "VENDU", venduLe: "26/03/2026 10:30", prixVente: 219.99, prixAchat: 100, marge: 119.99, nRetoursHistorique: 0 },
    { sku: "197512181525", gc: "197512181525", ref: "APPLE IPHONE 12 NOIR 64 GO", brand: "APPLE", dateAchat: "18/12/2025", statut: "VENDU", venduLe: "18/04/2026 10:24", prixVente: 199.99, prixAchat: 60, marge: 139.99, nRetoursHistorique: 0 },
    { sku: "197512181526", gc: "197512181526", ref: "APPLE IPHONE 11 BLANC 64 GO", brand: "APPLE", dateAchat: "18/12/2025", statut: "VENDU", venduLe: "20/06/2026 11:29", prixVente: 119.99, prixAchat: 30, marge: 89.99, nRetoursHistorique: 0 },
    { sku: "197512191533", gc: "197512191533", ref: "APPLE IPHONE 7 ARGENT 128 GO", brand: "APPLE", dateAchat: "19/12/2025", statut: "VENDU", venduLe: "17/01/2026 09:37", prixVente: 89.99, prixAchat: 20.6, marge: 69.39, nRetoursHistorique: 0 },
    { sku: "197512191574", gc: "197512191574", ref: "APPLE IPHONE 14 MAUVE 128 GO", brand: "APPLE", dateAchat: "19/12/2025", statut: "VENDU", venduLe: "30/01/2026 10:28", prixVente: 379.99, prixAchat: 230, marge: 149.99, nRetoursHistorique: 0 },
    { sku: "197512191697", gc: "197512191697", ref: "APPLE IPHONE 11 NOIR 64 GO", brand: "APPLE", dateAchat: "19/12/2025", statut: "VENDU", venduLe: "21/04/2026 18:24", prixVente: 149.99, prixAchat: 70, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197512191790", gc: "197512191790", ref: "APPLE IPHONE 13 PRO MAX GRAPHITE 256 GO", brand: "APPLE", dateAchat: "19/12/2025", statut: "VENDU", venduLe: "18/04/2026 18:17", prixVente: 464.99, prixAchat: 390, marge: 74.99, nRetoursHistorique: 0 },
    { sku: "197512191792", gc: "197512191792", ref: "XIAOMI REDMI 9C BLEU 32 GO", brand: "XIAOMI", dateAchat: "19/12/2025", statut: "VENDU", venduLe: "16/01/2026 14:52", prixVente: 79.99, prixAchat: 50, marge: 29.99, nRetoursHistorique: 0 },
    { sku: "197512191824", gc: "197512191824", ref: "SAMSUNG GALAXY A17 NOIR 128 GO", brand: "SAMSUNG", dateAchat: "19/12/2025", statut: "VENDU", venduLe: "07/02/2026 14:03", prixVente: 159.99, prixAchat: 120, marge: 39.99, nRetoursHistorique: 0 },
    { sku: "197512191825", gc: "197512191825", ref: "APPLE IPHONE 15 BLEU 128 GO / BACK", brand: "APPLE", dateAchat: "19/12/2025", statut: "VENDU", venduLe: "21/04/2026 17:39", prixVente: 382, prixAchat: 420, marge: -38, nRetoursHistorique: 1 },
    { sku: "197512191826", gc: "197512191826", ref: "APPLE IPHONE 15 PLUS BLEU 128 GO", brand: "APPLE", dateAchat: "19/12/2025", statut: "VENDU", venduLe: "05/05/2026 17:48", prixVente: 464.99, prixAchat: 400, marge: 64.99, nRetoursHistorique: 0 },
    { sku: "197512201853", gc: "197512201853", ref: "APPLE IPHONE 14 PRO VIOLET 256 GO", brand: "APPLE", dateAchat: "20/12/2025", statut: "VENDU", venduLe: "04/03/2026 15:54", prixVente: 569.99, prixAchat: 540, marge: 29.99, nRetoursHistorique: 0 },
    { sku: "197512201854", gc: "197512201854", ref: "APPLE IPHONE 14 PRO NOIR SIDERAL 256 GO", brand: "APPLE", dateAchat: "20/12/2025", statut: "VENDU", venduLe: "12/02/2026 17:04", prixVente: 569.99, prixAchat: 540, marge: 29.99, nRetoursHistorique: 0 },
    { sku: "197512201855", gc: "197512201855", ref: "APPLE IPHONE 15 PRO MAX TITANE NOIR 256 GO", brand: "APPLE", dateAchat: "20/12/2025", statut: "VENDU", venduLe: "10/04/2026 13:12", prixVente: 709.99, prixAchat: 612, marge: 97.99, nRetoursHistorique: 0 },
    { sku: "197512201882", gc: "197512201882", ref: "APPLE IPHONE 11 PRO VERT NUIT 64 GO", brand: "APPLE", dateAchat: "20/12/2025", statut: "RETOURNE_AVERIFIER", venduLe: null, prixVente: null, prixAchat: 140, marge: null, nRetoursHistorique: 1 },
    { sku: "197512201947", gc: "197512201947", ref: "XIAOMI REDMI 10C BLEU OCEAN 128 GO", brand: "XIAOMI", dateAchat: "20/12/2025", statut: "VENDU", venduLe: "20/04/2026 10:06", prixVente: 79.99, prixAchat: 45, marge: 34.99, nRetoursHistorique: 1 },
    { sku: "197512201950", gc: "197512201950", ref: "APPLE IPHONE 13 MINUIT 128 GO", brand: "APPLE", dateAchat: "20/12/2025", statut: "VENDU", venduLe: "16/03/2026 18:07", prixVente: 319.99, prixAchat: 200, marge: 119.99, nRetoursHistorique: 0 },
    { sku: "197512201952", gc: "197512201952", ref: "SAMSUNG GALAXY A05 NOIR 64 GO", brand: "SAMSUNG", dateAchat: "20/12/2025", statut: "VENDU", venduLe: "22/04/2026 15:31", prixVente: 89.99, prixAchat: 80, marge: 9.99, nRetoursHistorique: 1 },
    { sku: "197512201953", gc: "197512201953", ref: "SAMSUNG GALAXY A05S NOIR 64 GO", brand: "SAMSUNG", dateAchat: "20/12/2025", statut: "VENDU", venduLe: "12/01/2026 16:58", prixVente: 99.99, prixAchat: 50, marge: 49.99, nRetoursHistorique: 0 },
    { sku: "197512201958", gc: "197512201958", ref: "APPLE IPHONE 14 ROUGE 128 GO", brand: "APPLE", dateAchat: "20/12/2025", statut: "VENDU", venduLe: "05/02/2026 17:30", prixVente: 429, prixAchat: 340, marge: 89, nRetoursHistorique: 0 },
    { sku: "197512201959", gc: "197512201959", ref: "APPLE IPHONE 14 BLEU 128 GO", brand: "APPLE", dateAchat: "20/12/2025", statut: "VENDU", venduLe: "17/01/2026 17:23", prixVente: 429, prixAchat: 340, marge: 89, nRetoursHistorique: 0 },
    { sku: "197512202416", gc: "197512202416", ref: "APPLE IPHONE 13 PRO MAX VERT ALPIN 128 GO", brand: "APPLE", dateAchat: "20/12/2025", statut: "VENDU", venduLe: "30/04/2026 13:41", prixVente: 399.99, prixAchat: 228, marge: 171.99, nRetoursHistorique: 0 },
    { sku: "197512222556", gc: "197512222556", ref: "OPPO RENO 7 5G JAUNE", brand: "OPPO", dateAchat: "22/12/2025", statut: "RETOURNE_AVERIFIER", venduLe: null, prixVente: null, prixAchat: 60, marge: null, nRetoursHistorique: 1 },
    { sku: "197512222661", gc: "197512222661", ref: "APPLE IPHONE 12 MINI NOIR 64 GO", brand: "APPLE", dateAchat: "22/12/2025", statut: "VENDU", venduLe: "20/04/2026 19:07", prixVente: 179.99, prixAchat: 100, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197512232724", gc: "197512232724", ref: "APPLE IPHONE 16E BLANC 128 GO", brand: "APPLE", dateAchat: "23/12/2025", statut: "VENDU", venduLe: "07/03/2026 15:03", prixVente: 494.99, prixAchat: 320, marge: 174.99, nRetoursHistorique: 0 },
    { sku: "197512262972", gc: "197512262972", ref: "APPLE IPHONE 11 MAUVE 128 GO", brand: "APPLE", dateAchat: "26/12/2025", statut: "VENDU", venduLe: "02/05/2026 10:54", prixVente: 174.99, prixAchat: 120, marge: 54.99, nRetoursHistorique: 0 },
    { sku: "197512262975", gc: "197512262975", ref: "APPLE IPHONE 14 PRO MAX VIOLET INTENSE 128 GO", brand: "APPLE", dateAchat: "26/12/2025", statut: "VENDU", venduLe: "20/04/2026 18:29", prixVente: 560, prixAchat: 550, marge: 10, nRetoursHistorique: 0 },
    { sku: "197512272979", gc: "197512272979", ref: "APPLE IPHONE 12 MAUVE 64 GO", brand: "APPLE", dateAchat: "27/12/2025", statut: "VENDU", venduLe: "14/03/2026 14:37", prixVente: 239.99, prixAchat: 160, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197512272980", gc: "197512272980", ref: "APPLE IPHONE 15 NOIR 128 GO", brand: "APPLE", dateAchat: "27/12/2025", statut: "VENDU", venduLe: "25/02/2026 18:25", prixVente: 529.99, prixAchat: 390, marge: 139.99, nRetoursHistorique: 0 },
    { sku: "197512272997", gc: "197512272997", ref: "APPLE IPHONE 12 NOIR 64 GO", brand: "APPLE", dateAchat: "27/12/2025", statut: "VENDU", venduLe: "16/02/2026 19:08", prixVente: 209.99, prixAchat: 110, marge: 99.99, nRetoursHistorique: 0 },
    { sku: "197512273013", gc: "197512273013", ref: "APPLE IPHONE 14 LUMIERE STELLAIRE 128 GO", brand: "APPLE", dateAchat: "27/12/2025", statut: "VENDU", venduLe: "18/06/2026 16:55", prixVente: 254.99, prixAchat: 200, marge: 54.99, nRetoursHistorique: 0 },
    { sku: "197512273017", gc: "197512273017", ref: "APPLE IPHONE 11 ROUGE 128 GO", brand: "APPLE", dateAchat: "27/12/2025", statut: "VENDU", venduLe: "27/04/2026 16:38", prixVente: 209.99, prixAchat: 80, marge: 129.99, nRetoursHistorique: 0 },
    { sku: "197512273024", gc: "197512273024", ref: "APPLE IPHONE 13 PRO GRAPHITE 128 GO", brand: "APPLE", dateAchat: "27/12/2025", statut: "VENDU", venduLe: "18/02/2026 13:54", prixVente: 419.99, prixAchat: 350, marge: 69.99, nRetoursHistorique: 0 },
    { sku: "197512273025", gc: "197512273025", ref: "APPLE IPHONE 13 PRO MAX VERT ALPIN 128 GO", brand: "APPLE", dateAchat: "27/12/2025", statut: "VENDU", venduLe: "20/04/2026 12:45", prixVente: 419.99, prixAchat: 380, marge: 39.99, nRetoursHistorique: 0 },
    { sku: "197512293044", gc: "197512293044", ref: "SAMSUNG GALAXY S22 ULTRA NOIR 128 GO", brand: "SAMSUNG", dateAchat: "29/12/2025", statut: "VENDU", venduLe: "12/02/2026 17:35", prixVente: 379.99, prixAchat: 310, marge: 69.99, nRetoursHistorique: 0 },
    { sku: "197512293076", gc: "197512293076", ref: "APPLE IPHONE 11 BLANC 64 GO", brand: "APPLE", dateAchat: "29/12/2025", statut: "VENDU", venduLe: "15/04/2026 11:40", prixVente: 149.99, prixAchat: 100, marge: 49.99, nRetoursHistorique: 0 },
    { sku: "197512293133", gc: "197512293133", ref: "APPLE IPHONE 11 NOIR 128 GO", brand: "APPLE", dateAchat: "29/12/2025", statut: "VENDU", venduLe: "24/03/2026 16:27", prixVente: 204.99, prixAchat: 145.8, marge: 59.19, nRetoursHistorique: 0 },
    { sku: "197512293134", gc: "197512293134", ref: "APPLE IPHONE 11 NOIR 128 GO", brand: "APPLE", dateAchat: "29/12/2025", statut: "VENDU", venduLe: "10/04/2026 18:37", prixVente: 149.99, prixAchat: 135, marge: 14.99, nRetoursHistorique: 0 },
    { sku: "197512293135", gc: "197512293135", ref: "APPLE IPHONE 11 NOIR 128 GO", brand: "APPLE", dateAchat: "29/12/2025", statut: "VENDU", venduLe: "05/06/2026 16:30", prixVente: 159.99, prixAchat: 135, marge: 24.99, nRetoursHistorique: 1 },
    { sku: "197512293136", gc: "197512293136", ref: "APPLE IPHONE 11 NOIR 64 GO", brand: "APPLE", dateAchat: "29/12/2025", statut: "VENDU", venduLe: "31/03/2026 14:33", prixVente: 159.99, prixAchat: 123.12, marge: 36.87, nRetoursHistorique: 1 },
    { sku: "197512293137", gc: "197512293137", ref: "APPLE IPHONE 11 VERT 64 GO", brand: "APPLE", dateAchat: "29/12/2025", statut: "VENDU", venduLe: "28/03/2026 17:33", prixVente: 159.99, prixAchat: 112.32, marge: 47.67, nRetoursHistorique: 0 },
    { sku: "197512293139", gc: "197512293139", ref: "APPLE IPHONE 13 MINUIT 128 GO", brand: "APPLE", dateAchat: "29/12/2025", statut: "VENDU", venduLe: "21/03/2026 16:20", prixVente: 319.99, prixAchat: 247.32, marge: 72.67, nRetoursHistorique: 0 },
    { sku: "197512293140", gc: "197512293140", ref: "APPLE IPHONE 13 MINUIT 128 GO", brand: "APPLE", dateAchat: "29/12/2025", statut: "VENDU", venduLe: "24/03/2026 10:07", prixVente: 304.16, prixAchat: 225.72, marge: 79.27, nRetoursHistorique: 0 },
    { sku: "197512293142", gc: "197512293142", ref: "APPLE IPHONE XR NOIR 128 GO", brand: "APPLE", dateAchat: "29/12/2025", statut: "VENDU", venduLe: "28/02/2026 10:18", prixVente: 129.99, prixAchat: 132.84, marge: -2.85, nRetoursHistorique: 0 },
    { sku: "197512293407", gc: "197512293407", ref: "GOOGLE PIXEL 10 NOIR VOLCANIQUE 128 GO", brand: "GOOGLE", dateAchat: "29/12/2025", statut: "VENDU", venduLe: "02/05/2026 10:39", prixVente: 527, prixAchat: 470, marge: 57, nRetoursHistorique: 0 },
    { sku: "197512293470", gc: "197512293470", ref: "SAMSUNG GALAXY S21 NOIR 128 GO", brand: "SAMSUNG", dateAchat: "29/12/2025", statut: "VENDU", venduLe: "23/01/2026 12:21", prixVente: 219.99, prixAchat: 160, marge: 59.99, nRetoursHistorique: 0 },
    { sku: "197512303583", gc: "197512303583", ref: "APPLE IPHONE 12 PRO MAX BLEU PACIFIQUE 128 GO", brand: "APPLE", dateAchat: "30/12/2025", statut: "VENDU", venduLe: "17/01/2026 16:48", prixVente: 389.99, prixAchat: 260, marge: 129.99, nRetoursHistorique: 0 },
    { sku: "197512303594", gc: "197512303594", ref: "GOOGLE PIXEL 6 GRIS 128 GO", brand: "GOOGLE", dateAchat: "30/12/2025", statut: "VENDU", venduLe: "31/01/2026 12:20", prixVente: 174.99, prixAchat: 94, marge: 80.99, nRetoursHistorique: 0 },
    { sku: "197512303667", gc: "197512303667", ref: "APPLE IPHONE 12 PRO MAX GRAPHITE 128 GO", brand: "APPLE", dateAchat: "30/12/2025", statut: "VENDU", venduLe: "31/01/2026 13:04", prixVente: 389.99, prixAchat: 250, marge: 139.99, nRetoursHistorique: 0 },
    { sku: "197512303668", gc: "197512303668", ref: "APPLE IPHONE 16 OUTREMER 128 GO", brand: "APPLE", dateAchat: "30/12/2025", statut: "VENDU", venduLe: "17/01/2026 14:36", prixVente: 679.99, prixAchat: 550, marge: 129.99, nRetoursHistorique: 0 },
    { sku: "197512303669", gc: "197512303669", ref: "SAMSUNG GALAXY A41 BLEU PRISMATIQUE 64 GO", brand: "SAMSUNG", dateAchat: "30/12/2025", statut: "VENDU", venduLe: "04/04/2026 15:29", prixVente: 74.99, prixAchat: 60, marge: 14.99, nRetoursHistorique: 0 },
    { sku: "197512303670", gc: "197512303670", ref: "SAMSUNG GALAXY A14 5G NOIR 64 GO", brand: "SAMSUNG", dateAchat: "30/12/2025", statut: "VENDU", venduLe: "05/05/2026 18:45", prixVente: 109.99, prixAchat: 70, marge: 39.99, nRetoursHistorique: 0 },
    { sku: "197512303671", gc: "197512303671", ref: "APPLE IPHONE 13 VERT 128 GO", brand: "APPLE", dateAchat: "30/12/2025", statut: "VENDU", venduLe: "14/02/2026 18:12", prixVente: 329.99, prixAchat: 210, marge: 119.99, nRetoursHistorique: 0 },
    { sku: "197512303672", gc: "197512303672", ref: "APPLE IPHONE 16 PRO MAX TITANE SABLE 256 GO", brand: "APPLE", dateAchat: "30/12/2025", statut: "VENDU", venduLe: "22/05/2026 12:08", prixVente: 750, prixAchat: 590, marge: 160, nRetoursHistorique: 0 },
    { sku: "197512303673", gc: "197512303673", ref: "APPLE IPHONE 14 PLUS MINUIT 128 GO", brand: "APPLE", dateAchat: "30/12/2025", statut: "VENDU", venduLe: "03/06/2026 17:07", prixVente: 273.74, prixAchat: 230, marge: 43.74, nRetoursHistorique: 0 },
    { sku: "197512313718", gc: "197512313718", ref: "APPLE IPHONE 13 PRO BLEU ALPIN 128 GO", brand: "APPLE", dateAchat: "31/12/2025", statut: "VENDU", venduLe: "13/04/2026 16:48", prixVente: 364.99, prixAchat: 340, marge: 24.99, nRetoursHistorique: 0 },
    { sku: "197512313719", gc: "197512313719", ref: "SAMSUNG GALAXY A05S NOIR 64 GO", brand: "SAMSUNG", dateAchat: "31/12/2025", statut: "VENDU", venduLe: "28/02/2026 16:20", prixVente: 49.99, prixAchat: 40, marge: 9.99, nRetoursHistorique: 0 },
    { sku: "197512314073", gc: "197512314073", ref: "APPLE IPHONE 12 MAUVE 128 GO", brand: "APPLE", dateAchat: "31/12/2025", statut: "VENDU", venduLe: "13/05/2026 18:33", prixVente: 219.99, prixAchat: 120, marge: 99.99, nRetoursHistorique: 0 },
    { sku: "197512314074", gc: "197512314074", ref: "APPLE IPHONE 16 PRO MAX TITANE BLANC 256 GO", brand: "APPLE", dateAchat: "31/12/2025", statut: "VENDU", venduLe: "09/02/2026 17:13", prixVente: 969.99, prixAchat: 800, marge: 169.99, nRetoursHistorique: 0 },
    { sku: "197512314168", gc: "197512314168", ref: "SAMSUNG GALAXY S23 LAVANDE 128 GO", brand: "SAMSUNG", dateAchat: "31/12/2025", statut: "VENDU", venduLe: "05/02/2026 17:48", prixVente: 159.99, prixAchat: 244, marge: 105.99, nRetoursHistorique: 0 },
    { sku: "197601024498", gc: "197601024498", ref: "SAMSUNG GALAXY Z FOLD7 NOIR DE JAIS 256 GO", brand: "SAMSUNG", dateAchat: "02/01/2026", statut: "VENDU", venduLe: "28/01/2026 10:43", prixVente: 1199.99, prixAchat: 850, marge: 349.99, nRetoursHistorique: 0 },
    { sku: "197601024580", gc: "197601024580", ref: "SAMSUNG GALAXY S23 NOIR 128 GO", brand: "SAMSUNG", dateAchat: "02/01/2026", statut: "VENDU", venduLe: "13/02/2026 17:27", prixVente: 359.99, prixAchat: 305, marge: 54.99, nRetoursHistorique: 0 },
    { sku: "197601034774", gc: "197601034774", ref: "XIAOMI REDMI A3 NOIR 128 GO", brand: "XIAOMI", dateAchat: "03/01/2026", statut: "VENDU", venduLe: "15/01/2026 13:51", prixVente: 89.99, prixAchat: 50, marge: 39.99, nRetoursHistorique: 0 },
    { sku: "197601034853", gc: "197601034853", ref: "HUAWEI P30 PRO LAVANDE 128 GO", brand: "HUAWEI", dateAchat: "03/01/2026", statut: "VENDU", venduLe: "22/04/2026 18:48", prixVente: 159.99, prixAchat: 80, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197601054875", gc: "197601054875", ref: "APPLE IPHONE 14 PRO MAX VIOLET INTENSE 128 GO", brand: "APPLE", dateAchat: "05/01/2026", statut: "VENDU", venduLe: "18/04/2026 16:40", prixVente: 565, prixAchat: 350, marge: 215, nRetoursHistorique: 0 },
    { sku: "197601055086", gc: "197601055086", ref: "OPPO FIND X3 PRO BLEU 256 GO + MONTRE", brand: "OPPO", dateAchat: "05/01/2026", statut: "VENDU", venduLe: "27/03/2026 15:22", prixVente: 199.99, prixAchat: 140, marge: 59.99, nRetoursHistorique: 0 },
    { sku: "197601055087", gc: "197601055087", ref: "HUAWEI MATE 20 PRO NOIR 128 GO", brand: "HUAWEI", dateAchat: "05/01/2026", statut: "VENDU", venduLe: "02/02/2026 16:17", prixVente: 99, prixAchat: 40, marge: 59, nRetoursHistorique: 0 },
    { sku: "197601055095", gc: "197601055095", ref: "OPPO FIND X 3 BLEU 256 GO", brand: "OPPO", dateAchat: "05/01/2026", statut: "VENDU", venduLe: "30/05/2026 15:44", prixVente: 159.99, prixAchat: 80, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197601065257", gc: "197601065257", ref: "SAMSUNG GALAXY A17 GRIS 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "22/06/2026 17:28", prixVente: 135.99, prixAchat: 130, marge: 5.99, nRetoursHistorique: 0 },
    { sku: "197601065258", gc: "197601065258", ref: "SAMSUNG GALAXY A17 NOIR 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "20/06/2026 18:56", prixVente: 127.49, prixAchat: 130, marge: -2.51, nRetoursHistorique: 0 },
    { sku: "197601065259", gc: "197601065259", ref: "SAMSUNG GALAXY A17 BLEU 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "20/03/2026 14:17", prixVente: 150, prixAchat: 130, marge: 20, nRetoursHistorique: 0 },
    { sku: "197601065260", gc: "197601065260", ref: "SAMSUNG GALAXY A07 NOIR 64 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "16/06/2026 12:14", prixVente: 109.99, prixAchat: 85, marge: 24.99, nRetoursHistorique: 0 },
    { sku: "197601065261", gc: "197601065261", ref: "SAMSUNG GALAXY A07 VERT 64 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "27/04/2026 10:24", prixVente: 119.99, prixAchat: 85, marge: 34.99, nRetoursHistorique: 0 },
    { sku: "197601065262", gc: "197601065262", ref: "SAMSUNG GALAXY A07 VIOLET CLAIR 64 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "06/05/2026 10:58", prixVente: 119.99, prixAchat: 85, marge: 34.99, nRetoursHistorique: 0 },
    { sku: "197601065265", gc: "197601065265", ref: "XIAOMI REDMI A5 BLEU OCEAN 64 GO", brand: "XIAOMI", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "27/03/2026 13:23", prixVente: 104.99, prixAchat: 69, marge: 35.99, nRetoursHistorique: 0 },
    { sku: "197601065266", gc: "197601065266", ref: "SAMSUNG GALAXY A55 5G BLEU NUIT 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "05/06/2026 19:01", prixVente: 269.99, prixAchat: 195, marge: 74.99, nRetoursHistorique: 0 },
    { sku: "197601065267", gc: "197601065267", ref: "SAMSUNG GALAXY A55 5G BLEU NUIT 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "05/05/2026 14:44", prixVente: 244.99, prixAchat: 195, marge: 49.99, nRetoursHistorique: 0 },
    { sku: "197601065268", gc: "197601065268", ref: "SAMSUNG GALAXY A32 5G AWESOME BLACK 64 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "07/03/2026 16:43", prixVente: 124.99, prixAchat: 85, marge: 39.99, nRetoursHistorique: 0 },
    { sku: "197601065269", gc: "197601065269", ref: "SAMSUNG GALAXY A20E NOIR 32 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "06/06/2026 19:07", prixVente: 74.99, prixAchat: 50, marge: 24.99, nRetoursHistorique: 0 },
    { sku: "197601065272", gc: "197601065272", ref: "SAMSUNG GALAXY A34 5G NOIR 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "02/02/2026 10:24", prixVente: 204.99, prixAchat: 150, marge: 54.99, nRetoursHistorique: 0 },
    { sku: "197601065273", gc: "197601065273", ref: "SAMSUNG GALAXY A32 5G AWESOME BLACK 64 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "03/06/2026 18:03", prixVente: 93.74, prixAchat: 85, marge: 8.74, nRetoursHistorique: 0 },
    { sku: "197601065275", gc: "197601065275", ref: "SAMSUNG GALAXY A33 5G NOIR 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "02/04/2026 14:57", prixVente: 149.99, prixAchat: 100, marge: 49.99, nRetoursHistorique: 0 },
    { sku: "197601065276", gc: "197601065276", ref: "SAMSUNG GALAXY A34 5G NOIR 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "08/06/2026 17:58", prixVente: 174.99, prixAchat: 150, marge: 24.99, nRetoursHistorique: 0 },
    { sku: "197601065277", gc: "197601065277", ref: "SAMSUNG GALAXY A23 5G NOIR 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "09/05/2026 13:05", prixVente: 179.99, prixAchat: 100, marge: 24.99, nRetoursHistorique: 0 },
    { sku: "197601065278", gc: "197601065278", ref: "SAMSUNG GALAXY A23 5G NOIR 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "19/03/2026 18:27", prixVente: 109.99, prixAchat: 100, marge: 9.99, nRetoursHistorique: 0 },
    { sku: "197601065279", gc: "197601065279", ref: "SAMSUNG GALAXY A35 5G BLEU NUIT 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "10/02/2026 18:41", prixVente: 215.99, prixAchat: 175, marge: 40.99, nRetoursHistorique: 0 },
    { sku: "197601065280", gc: "197601065280", ref: "SAMSUNG GALAXY A35 5G BLEU NUIT 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "12/06/2026 10:57", prixVente: 195.49, prixAchat: 175, marge: 20.49, nRetoursHistorique: 0 },
    { sku: "197601065282", gc: "197601065282", ref: "SAMSUNG GALAXY A50 NOIR 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "01/07/2026 14:26", prixVente: 109.99, prixAchat: 70, marge: 39.99, nRetoursHistorique: 0 },
    { sku: "197601065283", gc: "197601065283", ref: "SAMSUNG GALAXY A50 NOIR 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "08/05/2026 15:33", prixVente: 114.99, prixAchat: 70, marge: 44.99, nRetoursHistorique: 0 },
    { sku: "197601065284", gc: "197601065284", ref: "SAMSUNG GALAXY S21 NOIR 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "02/04/2026 18:10", prixVente: 209.99, prixAchat: 155, marge: 54.99, nRetoursHistorique: 0 },
    { sku: "197601065285", gc: "197601065285", ref: "APPLE IPHONE 11 NOIR 64 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "28/02/2026 10:18", prixVente: 124.99, prixAchat: 150, marge: -25.01, nRetoursHistorique: 0 },
    { sku: "197601065286", gc: "197601065286", ref: "APPLE IPHONE 13 PRO ARGENT 128 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "15/05/2026 12:32", prixVente: 399.99, prixAchat: 350, marge: 49.99, nRetoursHistorique: 0 },
    { sku: "197601065287", gc: "197601065287", ref: "APPLE IPHONE 12 NOIR 64 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "06/05/2026 10:00", prixVente: 209.99, prixAchat: 175, marge: 34.99, nRetoursHistorique: 0 },
    { sku: "197601065288", gc: "197601065288", ref: "APPLE IPHONE 12 PRO GRAPHITE 256 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "RETOURNE_AVERIFIER", venduLe: null, prixVente: null, prixAchat: 285, marge: null, nRetoursHistorique: 1 },
    { sku: "197601065289", gc: "197601065289", ref: "APPLE IPHONE 13 PRO MAX GRAPHITE 128 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "RETOURNE_AVERIFIER", venduLe: null, prixVente: null, prixAchat: 420, marge: null, nRetoursHistorique: 1 },
    { sku: "197601065291", gc: "197601065291", ref: "APPLE IPHONE 12 PRO MAX BLEU PACIFIQUE", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "03/04/2026 15:09", prixVente: 369.99, prixAchat: 340, marge: 29.99, nRetoursHistorique: 0 },
    { sku: "197601065292", gc: "197601065292", ref: "APPLE IPHONE 13 PRO MAX BLEU ALPIN 128 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "12/03/2026 13:25", prixVente: 484.99, prixAchat: 420, marge: 64.99, nRetoursHistorique: 0 },
    { sku: "197601065293", gc: "197601065293", ref: "APPLE IPHONE XR NOIR 64 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "19/06/2026 10:26", prixVente: 99.99, prixAchat: 115, marge: -15.01, nRetoursHistorique: 1 },
    { sku: "197601065294", gc: "197601065294", ref: "APPLE IPHONE 12 VERT 128 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "10/01/2026 15:44", prixVente: 279.99, prixAchat: 205, marge: 74.99, nRetoursHistorique: 0 },
    { sku: "197601065295", gc: "197601065295", ref: "APPLE IPHONE XR NOIR 64 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "25/02/2026 12:37", prixVente: 109, prixAchat: 115, marge: -6, nRetoursHistorique: 0 },
    { sku: "197601065297", gc: "197601065297", ref: "APPLE IPHONE 12 BLEU 128 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "06/03/2026 14:08", prixVente: 204.99, prixAchat: 205, marge: -0.01, nRetoursHistorique: 0 },
    { sku: "197601065298", gc: "197601065298", ref: "APPLE IPHONE 12 BLANC 128 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "31/01/2026 14:20", prixVente: 279.99, prixAchat: 205, marge: 74.99, nRetoursHistorique: 0 },
    { sku: "197601065301", gc: "197601065301", ref: "APPLE IPHONE SE (2020) ROUGE 64 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "12/03/2026 18:39", prixVente: 89.99, prixAchat: 90, marge: -0.01, nRetoursHistorique: 0 },
    { sku: "197601065302", gc: "197601065302", ref: "APPLE IPHONE SE (2020) NOIR 64 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "26/03/2026 18:21", prixVente: 94.99, prixAchat: 90, marge: 4.99, nRetoursHistorique: 0 },
    { sku: "197601065303", gc: "197601065303", ref: "APPLE IPHONE SE (2020) NOIR 64 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "24/03/2026 12:53", prixVente: 94.99, prixAchat: 90, marge: 4.99, nRetoursHistorique: 0 },
    { sku: "197601065304", gc: "197601065304", ref: "SAMSUNG GALAXY A33 5G NOIR 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "02/02/2026 15:54", prixVente: 164.99, prixAchat: 100, marge: 64.99, nRetoursHistorique: 0 },
    { sku: "197601065306", gc: "197601065306", ref: "APPLE IPHONE 15 BLEU 128 GO / BACK", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "20/04/2026 10:20", prixVente: 382, prixAchat: 360, marge: 22, nRetoursHistorique: 1 },
    { sku: "197601065307", gc: "197601065307", ref: "SAMSUNG GALAXY A20E NOIR 32 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "12/01/2026 12:51", prixVente: 89.99, prixAchat: 60, marge: 29.99, nRetoursHistorique: 0 },
    { sku: "197601065308", gc: "197601065308", ref: "SAMSUNG GALAXY S23 NOIR 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "08/04/2026 18:22", prixVente: 329.99, prixAchat: 250, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197601065309", gc: "197601065309", ref: "SAMSUNG GALAXY A54 5G NOIR 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "18/03/2026 18:43", prixVente: 169.99, prixAchat: 150, marge: 19.99, nRetoursHistorique: 0 },
    { sku: "197601065310", gc: "197601065310", ref: "SAMSUNG GALAXY A16 GRIS 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "29/01/2026 18:05", prixVente: 149.99, prixAchat: 100, marge: 49.99, nRetoursHistorique: 0 },
    { sku: "197601065311", gc: "197601065311", ref: "APPLE IPHONE SE (2022) 64 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "10/04/2026 11:43", prixVente: 129.99, prixAchat: 130, marge: -0.01, nRetoursHistorique: 0 },
    { sku: "197601065313", gc: "197601065313", ref: "APPLE IPHONE 12 MINI NOIR 64 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "17/01/2026 18:18", prixVente: 229.99, prixAchat: 150, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197601065314", gc: "197601065314", ref: "SAMSUNG GALAXY A13 NOIR 64 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "31/03/2026 17:25", prixVente: 74.99, prixAchat: 80, marge: -5.01, nRetoursHistorique: 0 },
    { sku: "197601065316", gc: "197601065316", ref: "SAMSUNG GALAXY S20 FE BLEU 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "05/06/2026 12:19", prixVente: 159.99, prixAchat: 130, marge: 29.99, nRetoursHistorique: 2 },
    { sku: "197601065317", gc: "197601065317", ref: "SAMSUNG GALAXY A12 NOIR 64 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "11/04/2026 11:48", prixVente: 104.99, prixAchat: 80, marge: 24.99, nRetoursHistorique: 0 },
    { sku: "197601065318", gc: "197601065318", ref: "SAMSUNG GALAXY A32 5G AWESOME BLACK 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "02/03/2026 18:27", prixVente: 139.99, prixAchat: 90, marge: 49.99, nRetoursHistorique: 0 },
    { sku: "197601065319", gc: "197601065319", ref: "SAMSUNG GALAXY A40 BLEU 64 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "13/01/2026 12:11", prixVente: 99.99, prixAchat: 70, marge: 29.99, nRetoursHistorique: 0 },
    { sku: "197601065320", gc: "197601065320", ref: "APPLE IPHONE 12 PRO GRAPHITE 128 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "01/07/2026 10:50", prixVente: 259.99, prixAchat: 200, marge: 59.99, nRetoursHistorique: 1 },
    { sku: "197601065321", gc: "197601065321", ref: "APPLE IPHONE 16 ROSE 128 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "07/02/2026 17:52", prixVente: 644.99, prixAchat: 500, marge: 144.99, nRetoursHistorique: 0 },
    { sku: "197601065323", gc: "197601065323", ref: "APPLE IPHONE 12 NOIR 128 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "10/02/2026 13:10", prixVente: 239.99, prixAchat: 180, marge: 59.99, nRetoursHistorique: 0 },
    { sku: "197601065324", gc: "197601065324", ref: "APPLE IPHONE 13 PRO GRAPHITE 128 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "20/03/2026 18:11", prixVente: 429.99, prixAchat: 350, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197601065325", gc: "197601065325", ref: "APPLE IPHONE 13 PRO MAX GRAPHITE 256 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "26/02/2026 13:55", prixVente: 524.99, prixAchat: 400, marge: 124.99, nRetoursHistorique: 0 },
    { sku: "197601065326", gc: "197601065326", ref: "APPLE IPHONE SE (2020) NOIR 128 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "08/04/2026 15:50", prixVente: 104.99, prixAchat: 150, marge: -45.01, nRetoursHistorique: 0 },
    { sku: "197601065327", gc: "197601065327", ref: "APPLE IPHONE 11 PRO GRIS SIDERAL 64 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "20/02/2026 15:41", prixVente: 199.99, prixAchat: 150, marge: 49.99, nRetoursHistorique: 0 },
    { sku: "197601065328", gc: "197601065328", ref: "APPLE IPHONE 11 PRO GRIS SIDERAL 64 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "14/03/2026 11:52", prixVente: 179.99, prixAchat: 150, marge: 29.99, nRetoursHistorique: 0 },
    { sku: "197601065394", gc: "197601065394", ref: "XIAOMI 15T NOIR 256 GO", brand: "XIAOMI", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "04/04/2026 09:50", prixVente: 339.99, prixAchat: 310, marge: 29.99, nRetoursHistorique: 0 },
    { sku: "197601065493", gc: "197601065493", ref: "SAMSUNG GALAXY A26 5G NOIR 128 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "11/04/2026 14:43", prixVente: 204.99, prixAchat: 108, marge: 96.99, nRetoursHistorique: 0 },
    { sku: "197601065500", gc: "197601065500", ref: "HUAWEI P20 LITE NOIR MINUIT 64 GO", brand: "HUAWEI", dateAchat: "06/01/2026", statut: "RETOURNE_AVERIFIER", venduLe: null, prixVente: null, prixAchat: 35, marge: null, nRetoursHistorique: 1 },
    { sku: "197601065501", gc: "197601065501", ref: "APPLE IPHONE 11 BLANC 128 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "02/03/2026 18:14", prixVente: 209.99, prixAchat: 79.99, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197601085718", gc: "197601085718", ref: "XIAOMI POCO X6 PRO 5G JAUNE 512 GO", brand: "XIAOMI", dateAchat: "08/01/2026", statut: "VENDU", venduLe: "09/03/2026 10:53", prixVente: 199.99, prixAchat: 120, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197601085723", gc: "197601085723", ref: "SAMSUNG GALAXY A36 5G NOIR 256 GO", brand: "SAMSUNG", dateAchat: "08/01/2026", statut: "VENDU", venduLe: "18/04/2026 11:08", prixVente: 279.99, prixAchat: 200, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197601085877", gc: "197601085877", ref: "APPLE IPHONE 12 MAUVE 128 GO", brand: "APPLE", dateAchat: "08/01/2026", statut: "VENDU", venduLe: "01/07/2026 11:17", prixVente: 219.99, prixAchat: 90, marge: 129.99, nRetoursHistorique: 0 },
    { sku: "197601085881", gc: "197601085881", ref: "SAMSUNG S21 FE 5G OLIVE 128 GO", brand: "SAMSUNG", dateAchat: "08/01/2026", statut: "VENDU", venduLe: "24/02/2026 16:02", prixVente: 239.99, prixAchat: 160, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197601096085", gc: "197601096085", ref: "SAMSUNG GALAXY S24 PLUS GRIS MARBRE 256 GO", brand: "SAMSUNG", dateAchat: "09/01/2026", statut: "VENDU", venduLe: "27/01/2026 17:00", prixVente: 499.99, prixAchat: 350, marge: 149.99, nRetoursHistorique: 0 },
    { sku: "197601096126", gc: "197601096126", ref: "APPLE IPHONE 11 ROUGE 64 GO", brand: "APPLE", dateAchat: "09/01/2026", statut: "VENDU", venduLe: "19/01/2026 11:37", prixVente: 169.99, prixAchat: 75, marge: 94.99, nRetoursHistorique: 0 },
    { sku: "197601096127", gc: "197601096127", ref: "OPPO FIND X5 PRO NOIR STELLAIRE 256 GO", brand: "OPPO", dateAchat: "09/01/2026", statut: "VENDU", venduLe: "21/02/2026 14:27", prixVente: 259.99, prixAchat: 170, marge: 89.99, nRetoursHistorique: 0 },
    { sku: "197601106154", gc: "197601106154", ref: "APPLE IPHONE 15 PRO TITANE NATUREL 128 GO", brand: "APPLE", dateAchat: "10/01/2026", statut: "VENDU", venduLe: "28/04/2026 18:59", prixVente: 500, prixAchat: 360, marge: 140, nRetoursHistorique: 0 },
    { sku: "197601106155", gc: "197601106155", ref: "APPLE IPHONE 16 PRO MAX TITANE NATUREL 256 GO", brand: "APPLE", dateAchat: "10/01/2026", statut: "VENDU", venduLe: "09/03/2026 09:41", prixVente: 849.99, prixAchat: 800, marge: 49.99, nRetoursHistorique: 0 },
    { sku: "197601106313", gc: "197601106313", ref: "SAMSUNG GALAXY Z FOLD4 GRAYGREEN 256 GO", brand: "SAMSUNG", dateAchat: "10/01/2026", statut: "VENDU", venduLe: "16/02/2026 11:20", prixVente: 529.99, prixAchat: 350, marge: 179.99, nRetoursHistorique: 0 },
    { sku: "197601106323", gc: "197601106323", ref: "APPLE IPHONE 16 PRO MAX TITANE NATUREL 512 GO", brand: "APPLE", dateAchat: "10/01/2026", statut: "VENDU", venduLe: "18/03/2026 16:54", prixVente: 979.99, prixAchat: 820, marge: 159.99, nRetoursHistorique: 0 },
    { sku: "197601106324", gc: "197601106324", ref: "SAMSUNG GALAXY S23 ULTRA NOIR 256 GO", brand: "SAMSUNG", dateAchat: "10/01/2026", statut: "VENDU", venduLe: "29/04/2026 12:04", prixVente: 509.99, prixAchat: 400, marge: 109.99, nRetoursHistorique: 1 },
    { sku: "197601106450", gc: "197601106450", ref: "APPLE IPHONE 14 PRO MAX OR 128 GO", brand: "APPLE", dateAchat: "10/01/2026", statut: "VENDU", venduLe: "10/04/2026 18:17", prixVente: 579.99, prixAchat: 400, marge: 179.99, nRetoursHistorique: 0 },
    { sku: "197601126555", gc: "197601126555", ref: "APPLE IPHONE SE (2020) NOIR 64 GO", brand: "APPLE", dateAchat: "12/01/2026", statut: "VENDU", venduLe: "22/06/2026 18:48", prixVente: 104.99, prixAchat: 70, marge: 34.99, nRetoursHistorique: 0 },
    { sku: "197601126602", gc: "197601126602", ref: "MOTOROLA MOTO E14 GRIS ANTHRACITE 64 GO", brand: "MOTOROLA", dateAchat: "12/01/2026", statut: "VENDU", venduLe: "20/01/2026 17:27", prixVente: 84.99, prixAchat: 40, marge: 44.99, nRetoursHistorique: 0 },
    { sku: "197601136740", gc: "197601136740", ref: "APPLE IPHONE 15 PLUS NOIR 128 GO", brand: "APPLE", dateAchat: "13/01/2026", statut: "VENDU", venduLe: "07/03/2026 14:08", prixVente: 484.99, prixAchat: 380, marge: 104.99, nRetoursHistorique: 0 },
    { sku: "197601146773", gc: "197601146773", ref: "XIAOMI REDMI 12C GRIS GRAPHITE 32 GO", brand: "XIAOMI", dateAchat: "14/01/2026", statut: "VENDU", venduLe: "24/06/2026 10:01", prixVente: 63.99, prixAchat: 48.33, marge: 15.66, nRetoursHistorique: 0 },
    { sku: "197601146774", gc: "197601146774", ref: "XIAOMI REDMI 12C GRIS GRAPHITE 32 GO", brand: "XIAOMI", dateAchat: "14/01/2026", statut: "VENDU", venduLe: "09/03/2026 11:37", prixVente: 99.99, prixAchat: 48.33, marge: 51.66, nRetoursHistorique: 0 },
    { sku: "197601146776", gc: "197601146776", ref: "XIAOMI REDMI 12C GRIS GRAPHITE 32 GO", brand: "XIAOMI", dateAchat: "14/01/2026", statut: "VENDU", venduLe: "22/06/2026 12:15", prixVente: 59.99, prixAchat: 48.35, marge: 11.64, nRetoursHistorique: 1 },
    { sku: "197601167676", gc: "197601167676", ref: "SAMSUNG GALAXY A32 5G AWESOME BLACK 128 GO", brand: "SAMSUNG", dateAchat: "16/01/2026", statut: "VENDU", venduLe: "04/04/2026 17:06", prixVente: 139.99, prixAchat: 90, marge: 49.99, nRetoursHistorique: 0 },
    { sku: "197601167699", gc: "197601167699", ref: "APPLE IPHONE 14 PRO NOIR SIDERAL 256 GO", brand: "APPLE", dateAchat: "16/01/2026", statut: "VENDU", venduLe: "17/06/2026 17:21", prixVente: 344.99, prixAchat: 350, marge: -5.01, nRetoursHistorique: 0 },
    { sku: "197601177765", gc: "197601177765", ref: "SAMSUNG GALAXY S22 ULTRA NOIR 128 GO", brand: "SAMSUNG", dateAchat: "17/01/2026", statut: "VENDU", venduLe: "28/03/2026 11:25", prixVente: 404.99, prixAchat: 315, marge: 89.99, nRetoursHistorique: 0 },
    { sku: "197601177874", gc: "197601177874", ref: "APPLE IPHONE 14 LUMIERE STELLAIRE 128 GO", brand: "APPLE", dateAchat: "17/01/2026", statut: "VENDU", venduLe: "14/03/2026 12:03", prixVente: 374.99, prixAchat: 230, marge: 144.99, nRetoursHistorique: 0 },
    { sku: "197601178084", gc: "197601178084", ref: "APPLE IPHONE 14 PRO NOIR SIDERAL 128 GO", brand: "APPLE", dateAchat: "17/01/2026", statut: "VENDU", venduLe: "16/05/2026 11:00", prixVente: 489.99, prixAchat: 400, marge: 89.99, nRetoursHistorique: 1 },
    { sku: "197601178098", gc: "197601178098", ref: "APPLE IPHONE 15 NOIR 128 GO", brand: "APPLE", dateAchat: "17/01/2026", statut: "VENDU", venduLe: "06/03/2026 11:53", prixVente: 399.99, prixAchat: 330, marge: 69.99, nRetoursHistorique: 0 },
    { sku: "197601198127", gc: "197601198127", ref: "APPLE IPHONE 16 NOIR 128 GO", brand: "APPLE", dateAchat: "19/01/2026", statut: "VENDU", venduLe: "08/04/2026 15:12", prixVente: 604.99, prixAchat: 400, marge: 204.99, nRetoursHistorique: 0 },
    { sku: "197601198246", gc: "197601198246", ref: "APPLE IPHONE 16 PRO MAX TITANE SABLE 256 GO", brand: "APPLE", dateAchat: "19/01/2026", statut: "VENDU", venduLe: "06/05/2026 16:11", prixVente: 874.99, prixAchat: 750, marge: 124.99, nRetoursHistorique: 0 },
    { sku: "197601208353", gc: "197601208353", ref: "APPLE IPHONE 14 MAUVE 128 GO", brand: "APPLE", dateAchat: "20/01/2026", statut: "RETOURNE_AVERIFIER", venduLe: null, prixVente: null, prixAchat: 250, marge: null, nRetoursHistorique: 1 },
    { sku: "197601228650", gc: "197601228650", ref: "APPLE IPHONE 14 PRO VIOLET 256 GO", brand: "APPLE", dateAchat: "22/01/2026", statut: "VENDU", venduLe: "04/03/2026 16:06", prixVente: 134.99, prixAchat: 90, marge: 44.99, nRetoursHistorique: 0 },
    { sku: "197601238773", gc: "197601238773", ref: "APPLE IPHONE XS MAX OR 64 GO", brand: "APPLE", dateAchat: "23/01/2026", statut: "VENDU", venduLe: "14/02/2026 10:50", prixVente: 184.99, prixAchat: 75, marge: 109.99, nRetoursHistorique: 0 },
    { sku: "197601238775", gc: "197601238775", ref: "APPLE IPHONE 15 PRO TITANE NOIR 128 GO", brand: "APPLE", dateAchat: "23/01/2026", statut: "VENDU", venduLe: "13/02/2026 19:23", prixVente: 669.99, prixAchat: 550, marge: 119.99, nRetoursHistorique: 1 },
    { sku: "197601238812", gc: "197601238812", ref: "APPLE IPHONE AIR NOIR SIDERAL 256 GO", brand: "APPLE", dateAchat: "23/01/2026", statut: "VENDU", venduLe: "21/02/2026 15:44", prixVente: 721, prixAchat: 701, marge: 20, nRetoursHistorique: 0 },
    { sku: "197601238814", gc: "197601238814", ref: "SAMSUNG GALAXY Z FOLD6 GRIS 256 GO", brand: "SAMSUNG", dateAchat: "23/01/2026", statut: "VENDU", venduLe: "09/02/2026 10:36", prixVente: 769.99, prixAchat: 400, marge: 369.99, nRetoursHistorique: 0 },
    { sku: "197601248972", gc: "197601248972", ref: "XIAOMI REDMI A2 BLEU 32 GO", brand: "XIAOMI", dateAchat: "24/01/2026", statut: "VENDU", venduLe: "23/05/2026 11:15", prixVente: 74.99, prixAchat: 20, marge: 54.99, nRetoursHistorique: 1 },
    { sku: "197601249191", gc: "197601249191", ref: "APPLE IPHONE 14 PRO MAX VIOLET INTENSE 512 GO", brand: "APPLE", dateAchat: "24/01/2026", statut: "RETOURNE_AVERIFIER", venduLe: null, prixVente: null, prixAchat: 460, marge: null, nRetoursHistorique: 2 },
    { sku: "197601269327", gc: "197601269327", ref: "APPLE IPHONE 11 NOIR 64 GO", brand: "APPLE", dateAchat: "26/01/2026", statut: "VENDU", venduLe: "20/06/2026 15:56", prixVente: 149.99, prixAchat: 100, marge: 49.99, nRetoursHistorique: 0 },
    { sku: "197601269329", gc: "197601269329", ref: "HONOR 200 SMART NOIR 256 GO", brand: "HONOR", dateAchat: "26/01/2026", statut: "VENDU", venduLe: "16/05/2026 16:22", prixVente: 114.99, prixAchat: 55, marge: 59.99, nRetoursHistorique: 0 },
    { sku: "197601269330", gc: "197601269330", ref: "OPPO A57 GLOWING GREEN 64 GO", brand: "OPPO", dateAchat: "26/01/2026", statut: "VENDU", venduLe: "16/06/2026 11:37", prixVente: 67.49, prixAchat: 55, marge: 12.49, nRetoursHistorique: 0 },
    { sku: "197601269410", gc: "197601269410", ref: "BLACKVIEW BV6800 PRO NOIR 64 GO", brand: "AUTRE", dateAchat: "26/01/2026", statut: "VENDU", venduLe: "13/02/2026 18:53", prixVente: 79.99, prixAchat: 40, marge: 39.99, nRetoursHistorique: 0 },
    { sku: "197601269411", gc: "197601269411", ref: "SAMSUNG GALAXY S24 ARGENT 128 GO", brand: "SAMSUNG", dateAchat: "26/01/2026", statut: "VENDU", venduLe: "06/05/2026 13:43", prixVente: 330, prixAchat: 300, marge: 30, nRetoursHistorique: 0 },
    { sku: "197601269427", gc: "197601269427", ref: "APPLE IPHONE 13 BLEU 128 GO", brand: "APPLE", dateAchat: "26/01/2026", statut: "VENDU", venduLe: "20/03/2026 14:46", prixVente: 274.99, prixAchat: 170, marge: 104.99, nRetoursHistorique: 0 },
    { sku: "197601279583", gc: "197601279583", ref: "APPLE IPHONE 13 PRO MAX VERT ALPIN 256 GO", brand: "APPLE", dateAchat: "27/01/2026", statut: "VENDU", venduLe: "15/06/2026 12:10", prixVente: 359.99, prixAchat: 340, marge: 19.99, nRetoursHistorique: 0 },
    { sku: "197601289640", gc: "197601289640", ref: "GOOGLE PIXEL 7 BLANC NEIGE 128 GO", brand: "GOOGLE", dateAchat: "28/01/2026", statut: "VENDU", venduLe: "11/05/2026 10:24", prixVente: 189.99, prixAchat: 120, marge: 69.99, nRetoursHistorique: 0 },
    { sku: "197601299675", gc: "197601299675", ref: "SAMSUNG GALAXY Z FLIP7 BLEU NUIT 512 GO", brand: "SAMSUNG", dateAchat: "29/01/2026", statut: "VENDU", venduLe: "27/04/2026 14:18", prixVente: 729.99, prixAchat: 524, marge: 205.99, nRetoursHistorique: 1 },
    { sku: "197601299868", gc: "197601299868", ref: "OPPO RENO 2 Z NOIR 128 GO", brand: "OPPO", dateAchat: "29/01/2026", statut: "RETOURNE_AVERIFIER", venduLe: null, prixVente: null, prixAchat: 50, marge: null, nRetoursHistorique: 1 },
    { sku: "197601299872", gc: "197601299872", ref: "SAMSUNG GALAXY S25 PLUS BLEU NUIT 256 GO", brand: "SAMSUNG", dateAchat: "29/01/2026", statut: "VENDU", venduLe: "27/06/2026 14:07", prixVente: 590, prixAchat: 520, marge: 70, nRetoursHistorique: 0 },
    { sku: "197601309888", gc: "197601309888", ref: "SAMSUNG GALAXY Z FLIP6 BLEU 256 GO", brand: "SAMSUNG", dateAchat: "30/01/2026", statut: "VENDU", venduLe: "21/02/2026 18:38", prixVente: 489.99, prixAchat: 300, marge: 189.99, nRetoursHistorique: 0 },
    { sku: "197601309889", gc: "197601309889", ref: "XIAOMI REDMI 13C VERT 128 GO", brand: "XIAOMI", dateAchat: "30/01/2026", statut: "VENDU", venduLe: "02/03/2026 10:32", prixVente: 99.99, prixAchat: 50, marge: 49.99, nRetoursHistorique: 0 },
    { sku: "197601309890", gc: "197601309890", ref: "HONOR 200 SMART NOIR 256 GO", brand: "HONOR", dateAchat: "30/01/2026", statut: "VENDU", venduLe: "26/03/2026 17:12", prixVente: 114.99, prixAchat: 70, marge: 44.99, nRetoursHistorique: 0 },
    { sku: "197601309894", gc: "197601309894", ref: "APPLE IPHONE 13 MINUIT 128 GO", brand: "APPLE", dateAchat: "30/01/2026", statut: "VENDU", venduLe: "18/04/2026 15:15", prixVente: 284.99, prixAchat: 200, marge: 84.99, nRetoursHistorique: 0 },
    { sku: "197601309956", gc: "197601309956", ref: "APPLE IPHONE 13 ROSE 256 GO", brand: "APPLE", dateAchat: "30/01/2026", statut: "VENDU", venduLe: "29/05/2026 16:32", prixVente: 299.99, prixAchat: 210, marge: 89.99, nRetoursHistorique: 0 },
    { sku: "197601310047", gc: "197601310047", ref: "APPLE IPHONE X GRIS SIDERAL 64 GO", brand: "APPLE", dateAchat: "31/01/2026", statut: "VENDU", venduLe: "12/03/2026 15:06", prixVente: 94.99, prixAchat: 70, marge: 24.99, nRetoursHistorique: 0 },
    { sku: "197601310060", gc: "197601310060", ref: "APPLE IPHONE 12 BLANC 128 GO", brand: "APPLE", dateAchat: "31/01/2026", statut: "VENDU", venduLe: "19/03/2026 13:52", prixVente: 199.99, prixAchat: 160, marge: 39.99, nRetoursHistorique: 0 },
    { sku: "197601310061", gc: "197601310061", ref: "APPLE IPHONE XR NOIR 64 GO", brand: "APPLE", dateAchat: "31/01/2026", statut: "VENDU", venduLe: "12/06/2026 17:47", prixVente: 97.5, prixAchat: 20, marge: 77.5, nRetoursHistorique: 1 },
    { sku: "197601310084", gc: "197601310084", ref: "APPLE IPHONE 12 PRO BLEU PACIFIQUE 256 GO", brand: "APPLE", dateAchat: "31/01/2026", statut: "VENDU", venduLe: "07/02/2026 17:54", prixVente: 339.99, prixAchat: 260, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197601310101", gc: "197601310101", ref: "APPLE IPHONE 14 PLUS MINUIT 128 GO", brand: "APPLE", dateAchat: "31/01/2026", statut: "VENDU", venduLe: "13/03/2026 11:07", prixVente: 450, prixAchat: 280, marge: 170, nRetoursHistorique: 0 },
    { sku: "197602040822", gc: "197602040822", ref: "SAMSUNG GALAXY NOTE 9 NOIR 128 GO", brand: "SAMSUNG", dateAchat: "04/02/2026", statut: "VENDU", venduLe: "27/05/2026 16:58", prixVente: 144.99, prixAchat: 60, marge: 84.99, nRetoursHistorique: 0 },
    { sku: "197602051130", gc: "197602051130", ref: "APPLE IPHONE 14 PRO MAX NOIR SIDERAL 256 GO", brand: "APPLE", dateAchat: "05/02/2026", statut: "VENDU", venduLe: "02/05/2026 12:51", prixVente: 544.99, prixAchat: 500, marge: 44.99, nRetoursHistorique: 0 },
    { sku: "197602061274", gc: "197602061274", ref: "APPLE IPHONE 12 PRO MAX BLEU PACIFIQUE 128 GO", brand: "APPLE", dateAchat: "06/02/2026", statut: "VENDU", venduLe: "15/05/2026 14:35", prixVente: 299.99, prixAchat: 270, marge: 29.99, nRetoursHistorique: 0 },
    { sku: "197602071285", gc: "197602071285", ref: "SAMSUNG GALAXY A53 5G NOIR 128 GO", brand: "SAMSUNG", dateAchat: "07/02/2026", statut: "RETOURNE_AVERIFIER", venduLe: null, prixVente: null, prixAchat: 89, marge: null, nRetoursHistorique: 1 },
    { sku: "197602071286", gc: "197602071286", ref: "SAMSUNG GALAXY A54 5G VERT 128 GO", brand: "SAMSUNG", dateAchat: "07/02/2026", statut: "VENDU", venduLe: "28/05/2026 09:41", prixVente: 209.99, prixAchat: 148, marge: 61.99, nRetoursHistorique: 0 },
    { sku: "197602071287", gc: "197602071287", ref: "SAMSUNG GALAXY A16 BLEU NUIT 128 GO", brand: "SAMSUNG", dateAchat: "07/02/2026", statut: "VENDU", venduLe: "20/06/2026 12:22", prixVente: 129.99, prixAchat: 99, marge: 30.99, nRetoursHistorique: 0 },
    { sku: "197602071290", gc: "197602071290", ref: "SAMSUNG GALAXY A34 5G LAVANDE 128 GO", brand: "SAMSUNG", dateAchat: "07/02/2026", statut: "VENDU", venduLe: "01/07/2026 17:12", prixVente: 159.99, prixAchat: 110, marge: 49.99, nRetoursHistorique: 0 },
    { sku: "197602071291", gc: "197602071291", ref: "SAMSUNG S21 FE 5G OLIVE 128 GO", brand: "SAMSUNG", dateAchat: "07/02/2026", statut: "VENDU", venduLe: "30/03/2026 16:26", prixVente: 209.99, prixAchat: 149, marge: 60.99, nRetoursHistorique: 0 },
    { sku: "197602071292", gc: "197602071292", ref: "SAMSUNG GALAXY S21 FE 5G BLANC 128 GO", brand: "SAMSUNG", dateAchat: "07/02/2026", statut: "VENDU", venduLe: "15/05/2026 09:36", prixVente: 199.99, prixAchat: 149, marge: 50, nRetoursHistorique: 0 },
    { sku: "197602071293", gc: "197602071293", ref: "APPLE IPHONE 15 PRO TITANE BLANC 128 GO", brand: "APPLE", dateAchat: "07/02/2026", statut: "VENDU", venduLe: "04/06/2026 16:18", prixVente: 539.99, prixAchat: 503, marge: 36.99, nRetoursHistorique: 0 },
    { sku: "197602071294", gc: "197602071294", ref: "APPLE IPHONE 14 PRO OR 128 GO", brand: "APPLE", dateAchat: "07/02/2026", statut: "VENDU", venduLe: "25/06/2026 12:47", prixVente: 413.99, prixAchat: 503, marge: -89.01, nRetoursHistorique: 0 },
    { sku: "197602071295", gc: "197602071295", ref: "APPLE IPHONE 15 PRO TITANE BLANC 128 GO", brand: "APPLE", dateAchat: "07/02/2026", statut: "VENDU", venduLe: "19/05/2026 10:04", prixVente: 529.99, prixAchat: 503, marge: 26.99, nRetoursHistorique: 0 },
    { sku: "197602071296", gc: "197602071296", ref: "SAMSUNG GALAXY A52S 5G NOIR 128 GO", brand: "SAMSUNG", dateAchat: "07/02/2026", statut: "VENDU", venduLe: "06/06/2026 18:04", prixVente: 139.99, prixAchat: 78, marge: 61.99, nRetoursHistorique: 1 },
    { sku: "197602071297", gc: "197602071297", ref: "APPLE IPHONE 8 NOIR 64 GO", brand: "APPLE", dateAchat: "07/02/2026", statut: "VENDU", venduLe: "02/05/2026 16:44", prixVente: 89.99, prixAchat: 45, marge: 44.99, nRetoursHistorique: 0 },
    { sku: "197602071300", gc: "197602071300", ref: "SAMSUNG GALAXY A12 NOIR 32 GO", brand: "SAMSUNG", dateAchat: "07/02/2026", statut: "VENDU", venduLe: "12/06/2026 14:07", prixVente: 72.24, prixAchat: 65, marge: 7.24, nRetoursHistorique: 0 },
    { sku: "197602071301", gc: "197602071301", ref: "SAMSUNG GALAXY A14 NOIR 128 GO", brand: "SAMSUNG", dateAchat: "07/02/2026", statut: "VENDU", venduLe: "23/06/2026 17:31", prixVente: 99.99, prixAchat: 70, marge: 29.99, nRetoursHistorique: 1 },
    { sku: "197602071302", gc: "197602071302", ref: "SAMSUNG GALAXY A14 5G VERT 64 GO", brand: "SAMSUNG", dateAchat: "07/02/2026", statut: "VENDU", venduLe: "01/07/2026 14:33", prixVente: 119.99, prixAchat: 94, marge: 25.99, nRetoursHistorique: 0 },
    { sku: "197602071303", gc: "197602071303", ref: "SAMSUNG GALAXY A14 5G ARGENT 64 GO", brand: "SAMSUNG", dateAchat: "07/02/2026", statut: "VENDU", venduLe: "13/05/2026 18:27", prixVente: 119.99, prixAchat: 80, marge: 39.99, nRetoursHistorique: 0 },
    { sku: "197602071304", gc: "197602071304", ref: "SAMSUNG GALAXY S22 NOIR 128 GO", brand: "SAMSUNG", dateAchat: "07/02/2026", statut: "VENDU", venduLe: "28/02/2026 18:30", prixVente: 259.99, prixAchat: 154, marge: 105.99, nRetoursHistorique: 0 },
    { sku: "197602071310", gc: "197602071310", ref: "SAMSUNG GALAXY A06 GOLD 64 GO", brand: "SAMSUNG", dateAchat: "07/02/2026", statut: "RETOURNE_AVERIFIER", venduLe: null, prixVente: null, prixAchat: 89, marge: null, nRetoursHistorique: 1 },
    { sku: "197602071421", gc: "197602071421", ref: "HUAWEI P20 NOIR 128 GO", brand: "HUAWEI", dateAchat: "07/02/2026", statut: "VENDU", venduLe: "27/03/2026 10:41", prixVente: 99.99, prixAchat: 45, marge: 54.99, nRetoursHistorique: 0 },
    { sku: "197602071430", gc: "197602071430", ref: "APPLE IPHONE 13 BLEU 128 GO", brand: "APPLE", dateAchat: "07/02/2026", statut: "VENDU", venduLe: "09/04/2026 17:31", prixVente: 299.99, prixAchat: 190, marge: 109.99, nRetoursHistorique: 0 },
    { sku: "197602071442", gc: "197602071442", ref: "XIAOMI REDMI 14C 70 GO", brand: "XIAOMI", dateAchat: "07/02/2026", statut: "VENDU", venduLe: "28/05/2026 10:33", prixVente: 129.99, prixAchat: 70, marge: 59.99, nRetoursHistorique: 0 },
    { sku: "197602101501", gc: "197602101501", ref: "APPLE IPHONE 17 PRO BLEU INTENSE 256 GO", brand: "APPLE", dateAchat: "10/02/2026", statut: "VENDU", venduLe: "19/02/2026 14:42", prixVente: 1254.99, prixAchat: 1100, marge: 154.99, nRetoursHistorique: 0 },
    { sku: "197602111790", gc: "197602111790", ref: "SAMSUNG GALAXY A53 5G BLANC 128 GO", brand: "SAMSUNG", dateAchat: "11/02/2026", statut: "VENDU", venduLe: "16/05/2026 16:32", prixVente: 179.99, prixAchat: 90, marge: 89.99, nRetoursHistorique: 1 },
    { sku: "197602132683", gc: "197602132683", ref: "XIAOMI REDMI NOTE 10 5G AURORE 64 GO", brand: "XIAOMI", dateAchat: "13/02/2026", statut: "VENDU", venduLe: "30/06/2026 10:35", prixVente: 89.99, prixAchat: 30, marge: 59.99, nRetoursHistorique: 0 },
    { sku: "197602132690", gc: "197602132690", ref: "XIAOMI REDMI 15C NOIR 256 GO", brand: "XIAOMI", dateAchat: "13/02/2026", statut: "VENDU", venduLe: "07/03/2026 15:10", prixVente: 179.99, prixAchat: 100, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197602132698", gc: "197602132698", ref: "APPLE IPHONE 16 PRO TITANE SABLE 128 GO", brand: "APPLE", dateAchat: "13/02/2026", statut: "VENDU", venduLe: "02/03/2026 15:03", prixVente: 824.99, prixAchat: 670, marge: 154.99, nRetoursHistorique: 0 },
    { sku: "197602142752", gc: "197602142752", ref: "SAMSUNG GALAXY S9 BLEU CORAIL 64 GO", brand: "SAMSUNG", dateAchat: "14/02/2026", statut: "VENDU", venduLe: "25/04/2026 16:10", prixVente: 104.99, prixAchat: 65, marge: 39.99, nRetoursHistorique: 0 },
    { sku: "197602142773", gc: "197602142773", ref: "XIAOMI 13T BLEU ALPIN 256 GO", brand: "XIAOMI", dateAchat: "14/02/2026", statut: "VENDU", venduLe: "20/04/2026 12:05", prixVente: 200, prixAchat: 100, marge: 100, nRetoursHistorique: 0 },
    { sku: "197602162816", gc: "197602162816", ref: "SAMSUNG GALAXY Z FLIP7 CORAIL 512 GO", brand: "SAMSUNG", dateAchat: "16/02/2026", statut: "VENDU", venduLe: "30/04/2026 11:32", prixVente: 729.99, prixAchat: 540, marge: 189.99, nRetoursHistorique: 0 },
    { sku: "197602162911", gc: "197602162911", ref: "APPLE IPHONE 15 BLEU 128 GO", brand: "APPLE", dateAchat: "16/02/2026", statut: "VENDU", venduLe: "02/04/2026 16:59", prixVente: 449.99, prixAchat: 280, marge: 169.99, nRetoursHistorique: 0 },
    { sku: "197602162919", gc: "197602162919", ref: "APPLE IPHONE 14 PRO MAX VIOLET INTENSE 128 GO", brand: "APPLE", dateAchat: "16/02/2026", statut: "VENDU", venduLe: "18/04/2026 17:59", prixVente: 559, prixAchat: 290, marge: 269.99, nRetoursHistorique: 0 },
    { sku: "197602173276", gc: "197602173276", ref: "APPLE IPHONE 13 ROUGE 128 GO", brand: "APPLE", dateAchat: "17/02/2026", statut: "VENDU", venduLe: "13/03/2026 13:57", prixVente: 299.99, prixAchat: 154, marge: 145.99, nRetoursHistorique: 0 },
    { sku: "197602193566", gc: "197602193566", ref: "APPLE IPHONE AIR BLEU CIEL 256 GO", brand: "APPLE", dateAchat: "19/02/2026", statut: "VENDU", venduLe: "21/02/2026 14:29", prixVente: 934.99, prixAchat: 700, marge: 234.99, nRetoursHistorique: 0 },
    { sku: "197602203745", gc: "197602203745", ref: "HONOR 200 MIDNIGHT BLACK 512 GO", brand: "HONOR", dateAchat: "20/02/2026", statut: "VENDU", venduLe: "13/06/2026 16:43", prixVente: 159.99, prixAchat: 80, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197602213903", gc: "197602213903", ref: "APPLE IPHONE 16 PRO TITANE SABLE 128 GO", brand: "APPLE", dateAchat: "21/02/2026", statut: "VENDU", venduLe: "28/05/2026 14:53", prixVente: 769.99, prixAchat: 600, marge: 169.99, nRetoursHistorique: 0 },
    { sku: "197602213904", gc: "197602213904", ref: "HUAWEI P40 PRO NOIR 256 GO", brand: "HUAWEI", dateAchat: "21/02/2026", statut: "VENDU", venduLe: "22/04/2026 18:48", prixVente: 139.99, prixAchat: 100, marge: 39.99, nRetoursHistorique: 0 },
    { sku: "197602213911", gc: "197602213911", ref: "APPLE IPHONE 17 PRO ORANGE COSMIQUE 256 GO", brand: "APPLE", dateAchat: "21/02/2026", statut: "VENDU", venduLe: "25/02/2026 17:37", prixVente: 1209.99, prixAchat: 900, marge: 309.99, nRetoursHistorique: 0 },
    { sku: "197602213915", gc: "197602213915", ref: "APPLE IPHONE 11 VERT 256 GO", brand: "APPLE", dateAchat: "21/02/2026", statut: "VENDU", venduLe: "29/05/2026 10:52", prixVente: 229.99, prixAchat: 100, marge: 129.99, nRetoursHistorique: 0 },
    { sku: "197602213916", gc: "197602213916", ref: "APPLE IPHONE 14 PRO VIOLET 512 GO", brand: "APPLE", dateAchat: "21/02/2026", statut: "VENDU", venduLe: "13/06/2026 10:24", prixVente: 559.99, prixAchat: 400, marge: 159.99, nRetoursHistorique: 0 },
    { sku: "197602213938", gc: "197602213938", ref: "APPLE IPHONE 15 PRO MAX TITANE NATUREL 256 GO", brand: "APPLE", dateAchat: "21/02/2026", statut: "VENDU", venduLe: "16/03/2026 11:30", prixVente: 719.99, prixAchat: 400, marge: 319.99, nRetoursHistorique: 0 },
    { sku: "197602233940", gc: "197602233940", ref: "APPLE IPHONE 16 PRO MAX TITANE NOIR 256 GO", brand: "APPLE", dateAchat: "23/02/2026", statut: "VENDU", venduLe: "10/04/2026 17:38", prixVente: 854.99, prixAchat: 700, marge: 154.99, nRetoursHistorique: 0 },
    { sku: "197602244025", gc: "197602244025", ref: "OPPO A16 BLEU 64 GO", brand: "OPPO", dateAchat: "24/02/2026", statut: "VENDU", venduLe: "28/05/2026 13:31", prixVente: 94.99, prixAchat: 50, marge: 44.99, nRetoursHistorique: 0 },
    { sku: "197602244029", gc: "197602244029", ref: "APPLE IPHONE 17 PRO ARGENT 256 GO", brand: "APPLE", dateAchat: "24/02/2026", statut: "VENDU", venduLe: "05/03/2026 11:34", prixVente: 1209.99, prixAchat: 970, marge: 239.99, nRetoursHistorique: 0 },
    { sku: "197602244604", gc: "197602244604", ref: "GOOGLE PIXEL 7 PRO GRIS 128 GO", brand: "GOOGLE", dateAchat: "24/02/2026", statut: "VENDU", venduLe: "18/06/2026 16:40", prixVente: 167.99, prixAchat: 120, marge: 47.99, nRetoursHistorique: 0 },
    { sku: "197602254073", gc: "197602254073", ref: "MOTOROLA G56 5G NOIR + MOTO BUDS BASS", brand: "MOTOROLA", dateAchat: "25/02/2026", statut: "VENDU", venduLe: "02/03/2026 14:34", prixVente: 149.99, prixAchat: 75, marge: 74.99, nRetoursHistorique: 0 },
    { sku: "197602254099", gc: "197602254099", ref: "APPLE IPHONE 16 OUTREMER 128 GO", brand: "APPLE", dateAchat: "25/02/2026", statut: "VENDU", venduLe: "09/03/2026 16:42", prixVente: 649.99, prixAchat: 500, marge: 149.99, nRetoursHistorique: 0 },
    { sku: "197602264154", gc: "197602264154", ref: "APPLE IPHONE 17 BLEU INTENSE 256 GO", brand: "APPLE", dateAchat: "26/02/2026", statut: "VENDU", venduLe: "25/03/2026 14:30", prixVente: 864.99, prixAchat: 730, marge: 134.99, nRetoursHistorique: 0 },
    { sku: "197602274335", gc: "197602274335", ref: "APPLE IPHONE 12 BLEU 64 GO", brand: "APPLE", dateAchat: "27/02/2026", statut: "VENDU", venduLe: "22/04/2026 18:42", prixVente: 209.99, prixAchat: 90, marge: 119.99, nRetoursHistorique: 0 },
    { sku: "197602274351", gc: "197602274351", ref: "APPLE IPHONE 15 PRO TITANE BLEU 128 GO", brand: "APPLE", dateAchat: "27/02/2026", statut: "VENDU", venduLe: "25/04/2026 14:09", prixVente: 589.99, prixAchat: 460, marge: 129.99, nRetoursHistorique: 0 },
    { sku: "197602284502", gc: "197602284502", ref: "REDMI 13 NOIR 128 GO", brand: "XIAOMI", dateAchat: "28/02/2026", statut: "VENDU", venduLe: "25/05/2026 14:55", prixVente: 119.99, prixAchat: 80, marge: 39.99, nRetoursHistorique: 0 },
    { sku: "197602284503", gc: "197602284503", ref: "SAMSUNG GALAXY A36 5G NOIR 256 GO", brand: "SAMSUNG", dateAchat: "28/02/2026", statut: "VENDU", venduLe: "07/04/2026 16:45", prixVente: 269.99, prixAchat: 160, marge: 109.99, nRetoursHistorique: 0 },
    { sku: "197603024665", gc: "197603024665", ref: "APPLE IPHONE 16 NOIR 128 GO", brand: "APPLE", dateAchat: "02/03/2026", statut: "VENDU", venduLe: "09/03/2026 11:16", prixVente: 699.99, prixAchat: 520, marge: 179.99, nRetoursHistorique: 0 },
    { sku: "197603034671", gc: "197603034671", ref: "APPLE IPHONE 17 BLANC 256 GO", brand: "APPLE", dateAchat: "03/03/2026", statut: "VENDU", venduLe: "12/03/2026 18:06", prixVente: 914.99, prixAchat: 750, marge: 164.99, nRetoursHistorique: 0 },
    { sku: "197603044803", gc: "197603044803", ref: "APPLE IPHONE 14 PRO VIOLET INTENSE 128 GO", brand: "APPLE", dateAchat: "04/03/2026", statut: "VENDU", venduLe: "04/04/2026 14:57", prixVente: 574.99, prixAchat: 200, marge: 374.99, nRetoursHistorique: 0 },
    { sku: "197603044817", gc: "197603044817", ref: "XIAOMI 13T BLEU ALPIN 256 GO", brand: "XIAOMI", dateAchat: "04/03/2026", statut: "VENDU", venduLe: "24/06/2026 09:46", prixVente: 189.99, prixAchat: 100, marge: 89.99, nRetoursHistorique: 0 },
    { sku: "197603054818", gc: "197603054818", ref: "APPLE IPHONE 15 VERT 128 GO", brand: "APPLE", dateAchat: "05/03/2026", statut: "VENDU", venduLe: "09/06/2026 17:49", prixVente: 479.99, prixAchat: 330, marge: 149.99, nRetoursHistorique: 0 },
    { sku: "197603064952", gc: "197603064952", ref: "APPLE IPHONE 12 PRO BLEU PACIFIQUE 128 GO", brand: "APPLE", dateAchat: "06/03/2026", statut: "VENDU", venduLe: "16/05/2026 12:42", prixVente: 254.99, prixAchat: 230, marge: 24.99, nRetoursHistorique: 0 },
    { sku: "197603064954", gc: "197603064954", ref: "SAMSUNG GALAXY S21 NOIR 128 GO", brand: "SAMSUNG", dateAchat: "06/03/2026", statut: "VENDU", venduLe: "30/03/2026 09:46", prixVente: 194.99, prixAchat: 95, marge: 99.99, nRetoursHistorique: 0 },
    { sku: "197603064960", gc: "197603064960", ref: "SAMSUNG GALAXY S23 ULTRA NOIR 256 GO", brand: "SAMSUNG", dateAchat: "06/03/2026", statut: "VENDU", venduLe: "14/03/2026 13:38", prixVente: 469.99, prixAchat: 280, marge: 189.99, nRetoursHistorique: 0 },
    { sku: "197603075025", gc: "197603075025", ref: "APPLE IPHONE 14 PLUS BLEU 128 GO", brand: "APPLE", dateAchat: "07/03/2026", statut: "VENDU", venduLe: "10/04/2026 18:28", prixVente: 349.99, prixAchat: 220, marge: 129.99, nRetoursHistorique: 0 },
    { sku: "197603075027", gc: "197603075027", ref: "APPLE IPHONE 14 BLEU 128 GO", brand: "APPLE", dateAchat: "07/03/2026", statut: "VENDU", venduLe: "01/06/2026 16:19", prixVente: 379.99, prixAchat: 280, marge: 99.99, nRetoursHistorique: 0 },
    { sku: "197603075083", gc: "197603075083", ref: "HONOR 90 LITE 5G NOIR 256 GO", brand: "HONOR", dateAchat: "07/03/2026", statut: "VENDU", venduLe: "13/06/2026 15:53", prixVente: 129.99, prixAchat: 80, marge: 49.99, nRetoursHistorique: 0 },
    { sku: "197603125315", gc: "197603125315", ref: "APPLE IPHONE 15 PLUS BLEU 128 GO", brand: "APPLE", dateAchat: "12/03/2026", statut: "VENDU", venduLe: "04/04/2026 15:49", prixVente: 500, prixAchat: 330, marge: 170, nRetoursHistorique: 0 },
    { sku: "197603125316", gc: "197603125316", ref: "APPLE IPHONE 13 BLEU 128 GO", brand: "APPLE", dateAchat: "12/03/2026", statut: "VENDU", venduLe: "26/06/2026 14:20", prixVente: 251.99, prixAchat: 200, marge: 51.99, nRetoursHistorique: 0 },
    { sku: "197603125359", gc: "197603125359", ref: "APPLE IPHONE 13 BLEU 128 GO", brand: "APPLE", dateAchat: "12/03/2026", statut: "VENDU", venduLe: "01/07/2026 10:50", prixVente: 269.99, prixAchat: 180, marge: 89.99, nRetoursHistorique: 0 },
    { sku: "197603125360", gc: "197603125360", ref: "APPLE IPHONE 16 PRO TITANE NATUREL 128 GO", brand: "APPLE", dateAchat: "12/03/2026", statut: "VENDU", venduLe: "04/06/2026 18:03", prixVente: 749.99, prixAchat: 550, marge: 199.99, nRetoursHistorique: 2 },
    { sku: "197603165442", gc: "197603165442", ref: "APPLE IPHONE 15 NOIR 128 GO", brand: "APPLE", dateAchat: "16/03/2026", statut: "VENDU", venduLe: "15/05/2026 16:42", prixVente: 449.99, prixAchat: 330, marge: 119.99, nRetoursHistorique: 0 },
    { sku: "197603175526", gc: "197603175526", ref: "XIAOMI REDMI 15 5G NOIR 256G", brand: "XIAOMI", dateAchat: "17/03/2026", statut: "VENDU", venduLe: "17/03/2026 16:17", prixVente: 99.99, prixAchat: 50, marge: 49.99, nRetoursHistorique: 0 },
    { sku: "197603175597", gc: "197603175597", ref: "XIAOMI REDMI A5 MIDNIGHT BLACK 4 GO", brand: "XIAOMI", dateAchat: "17/03/2026", statut: "VENDU", venduLe: "27/06/2026 13:34", prixVente: 99.99, prixAchat: 60, marge: 39.99, nRetoursHistorique: 0 },
    { sku: "197603185612", gc: "197603185612", ref: "APPLE IPHONE 14 PRO NOIR SIDERAL 256 GO", brand: "APPLE", dateAchat: "18/03/2026", statut: "VENDU", venduLe: "16/06/2026 15:25", prixVente: 499.99, prixAchat: 300, marge: 199.99, nRetoursHistorique: 0 },
    { sku: "197603205662", gc: "197603205662", ref: "SAMSUNG GALAXY S23 ULTRA VERT 256 GO", brand: "SAMSUNG", dateAchat: "20/03/2026", statut: "VENDU", venduLe: "13/05/2026 12:19", prixVente: 429.99, prixAchat: 350, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197603215809", gc: "197603215809", ref: "SAMSUNG GALAXY Z FLIP7 BLEU NUIT 512 GO", brand: "SAMSUNG", dateAchat: "21/03/2026", statut: "VENDU", venduLe: "23/04/2026 10:57", prixVente: 729.99, prixAchat: 550, marge: 179.99, nRetoursHistorique: 0 },
    { sku: "197603216047", gc: "197603216047", ref: "APPLE IPHONE 13 BLANC 128 GO", brand: "APPLE", dateAchat: "21/03/2026", statut: "VENDU", venduLe: "18/04/2026 16:11", prixVente: 314.99, prixAchat: 200, marge: 114.99, nRetoursHistorique: 0 },
    { sku: "197603236083", gc: "197603236083", ref: "APPLE IPHONE X ARGENT 256 GO", brand: "APPLE", dateAchat: "23/03/2026", statut: "VENDU", venduLe: "18/06/2026 18:19", prixVente: 134.99, prixAchat: 90, marge: 44.99, nRetoursHistorique: 0 },
    { sku: "197603236084", gc: "197603236084", ref: "APPLE IPHONE 11 PRO GRIS SIDERAL 64 GO", brand: "APPLE", dateAchat: "23/03/2026", statut: "VENDU", venduLe: "25/04/2026 14:06", prixVente: 194.99, prixAchat: 130, marge: 64.99, nRetoursHistorique: 0 },
    { sku: "197603256210", gc: "197603256210", ref: "APPLE IPHONE 12 NOIR 64 GO", brand: "APPLE", dateAchat: "25/03/2026", statut: "VENDU", venduLe: "20/06/2026 15:42", prixVente: 204.99, prixAchat: 150, marge: 54.99, nRetoursHistorique: 0 },
    { sku: "197603256230", gc: "197603256230", ref: "APPLE IPHONE 16 PRO TITANE SABLE 128 GO", brand: "APPLE", dateAchat: "25/03/2026", statut: "VENDU", venduLe: "04/04/2026 14:42", prixVente: 799.99, prixAchat: 600, marge: 199.99, nRetoursHistorique: 0 },
    { sku: "197603266250", gc: "197603266250", ref: "SAMSUNG GALAXY A05S VERT 64 GO", brand: "SAMSUNG", dateAchat: "26/03/2026", statut: "VENDU", venduLe: "27/06/2026 13:09", prixVente: 99.99, prixAchat: 60, marge: 39.99, nRetoursHistorique: 0 },
    { sku: "197603266272", gc: "197603266272", ref: "APPLE IPHONE 16 OUTREMER 128 GO", brand: "APPLE", dateAchat: "26/03/2026", statut: "VENDU", venduLe: "28/03/2026 15:19", prixVente: 644.99, prixAchat: 420, marge: 224.99, nRetoursHistorique: 0 },
    { sku: "197603276363", gc: "197603276363", ref: "APPLE IPHONE 12 PRO GRAPHITE 128 GO", brand: "APPLE", dateAchat: "27/03/2026", statut: "VENDU", venduLe: "13/05/2026 17:14", prixVente: 274.99, prixAchat: 160, marge: 114.99, nRetoursHistorique: 0 },
    { sku: "197603286485", gc: "197603286485", ref: "APPLE IPHONE 15 PRO TITANE BLEU 256 GO", brand: "APPLE", dateAchat: "28/03/2026", statut: "VENDU", venduLe: "09/04/2026 18:23", prixVente: 609.99, prixAchat: 480, marge: 129.99, nRetoursHistorique: 0 },
    { sku: "197603286488", gc: "197603286488", ref: "XIAOMI REDMI NOTE 14 PRO 5G NOIR 256 GO", brand: "XIAOMI", dateAchat: "28/03/2026", statut: "VENDU", venduLe: "07/04/2026 11:59", prixVente: 209.99, prixAchat: 90, marge: 119.99, nRetoursHistorique: 0 },
    { sku: "197603286489", gc: "197603286489", ref: "APPLE IPHONE XR BLANC 64 GO", brand: "APPLE", dateAchat: "28/03/2026", statut: "VENDU", venduLe: "07/05/2026 17:08", prixVente: 144.99, prixAchat: 90, marge: 54.99, nRetoursHistorique: 0 },
    { sku: "197604016688", gc: "197604016688", ref: "SAMSUNG GALAXY S25 ULTRA NOIR ABSOLU TITANE 512 GO", brand: "SAMSUNG", dateAchat: "01/04/2026", statut: "VENDU", venduLe: "23/05/2026 10:12", prixVente: 759.99, prixAchat: 550, marge: 209.99, nRetoursHistorique: 1 },
    { sku: "197604047232", gc: "197604047232", ref: "APPLE IPHONE 16 ROSE 128 GO", brand: "APPLE", dateAchat: "04/04/2026", statut: "VENDU", venduLe: "23/04/2026 12:40", prixVente: 629.99, prixAchat: 450, marge: 179.99, nRetoursHistorique: 0 },
    { sku: "197604047238", gc: "197604047238", ref: "APPLE IPHONE 17 PRO MAX BLEU INTENSE 256 GO", brand: "APPLE", dateAchat: "04/04/2026", statut: "VENDU", venduLe: "20/04/2026 11:19", prixVente: 1359.99, prixAchat: 1100, marge: 259.99, nRetoursHistorique: 0 },
    { sku: "197604047239", gc: "197604047239", ref: "APPLE IPHONE 14 PRO NOIR SIDERAL 256 GO", brand: "APPLE", dateAchat: "04/04/2026", statut: "VENDU", venduLe: "08/06/2026 18:20", prixVente: 576.99, prixAchat: 350, marge: 229.99, nRetoursHistorique: 0 },
    { sku: "197604047243", gc: "197604047243", ref: "SAMSUNG GALAXY S24 PLUS GRIS MARBRE 512 GO", brand: "SAMSUNG", dateAchat: "04/04/2026", statut: "VENDU", venduLe: "25/04/2026 13:42", prixVente: 494.99, prixAchat: 310, marge: 184.99, nRetoursHistorique: 0 },
    { sku: "197604077269", gc: "197604077269", ref: "APPLE IPHONE 14 PRO NOIR SIDERAL 128 GO", brand: "APPLE", dateAchat: "07/04/2026", statut: "VENDU", venduLe: "10/04/2026 18:23", prixVente: 514.99, prixAchat: 370, marge: 144.99, nRetoursHistorique: 0 },
    { sku: "197604077274", gc: "197604077274", ref: "XIAOMI REDMI 14C NOIR 4 GO", brand: "XIAOMI", dateAchat: "07/04/2026", statut: "VENDU", venduLe: "27/05/2026 16:37", prixVente: 109.99, prixAchat: 50, marge: 59.99, nRetoursHistorique: 0 },
    { sku: "197604097331", gc: "197604097331", ref: "APPLE IPHONE 13 ROUGE 128 GO", brand: "APPLE", dateAchat: "09/04/2026", statut: "VENDU", venduLe: "18/04/2026 12:51", prixVente: 304.99, prixAchat: 160, marge: 144.99, nRetoursHistorique: 0 },
    { sku: "197604117382", gc: "197604117382", ref: "GOOGLE PIXEL 6 GRIS 128 GO", brand: "GOOGLE", dateAchat: "11/04/2026", statut: "VENDU", venduLe: "22/06/2026 12:15", prixVente: 149.99, prixAchat: 85, marge: 64.99, nRetoursHistorique: 0 },
    { sku: "197604137529", gc: "197604137529", ref: "APPLE IPHONE 13 PRO MAX BLEU ALPIN 128 GO", brand: "APPLE", dateAchat: "13/04/2026", statut: "VENDU", venduLe: "23/05/2026 14:17", prixVente: 409.99, prixAchat: 330, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197604157738", gc: "197604157738", ref: "APPLE IPHONE 17 PRO MAX ORANGE COSMIQUE 256 GO", brand: "APPLE", dateAchat: "15/04/2026", statut: "VENDU", venduLe: "08/05/2026 10:47", prixVente: 1345, prixAchat: 980, marge: 365, nRetoursHistorique: 0 },
    { sku: "197604167746", gc: "197604167746", ref: "APPLE IPHONE 13 MINUIT 128 GO", brand: "APPLE", dateAchat: "16/04/2026", statut: "VENDU", venduLe: "29/04/2026 11:56", prixVente: 299.99, prixAchat: 170, marge: 129.99, nRetoursHistorique: 0 },
    { sku: "197604178044", gc: "197604178044", ref: "APPLE IPHONE 14 PRO VIOLET INTENSE 128 GO", brand: "APPLE", dateAchat: "17/04/2026", statut: "VENDU", venduLe: "20/06/2026 17:09", prixVente: 409.99, prixAchat: 330, marge: 79.99, nRetoursHistorique: 2 },
    { sku: "197604188056", gc: "197604188056", ref: "APPLE IPHONE 17 PRO ORANGE COSMIQUEE 512 GO", brand: "APPLE", dateAchat: "18/04/2026", statut: "VENDU", venduLe: "13/06/2026 10:24", prixVente: 1263.49, prixAchat: 1000, marge: 263.49, nRetoursHistorique: 0 },
    { sku: "197604188124", gc: "197604188124", ref: "APPLE IPHONE 16 ROSE 128 GO", brand: "APPLE", dateAchat: "18/04/2026", statut: "VENDU", venduLe: "18/04/2026 18:33", prixVente: 589.99, prixAchat: 420, marge: 169.99, nRetoursHistorique: 0 },
    { sku: "197604208192", gc: "197604208192", ref: "SAMSUNG GALAXY A25 5G BLEU 128 GO", brand: "SAMSUNG", dateAchat: "20/04/2026", statut: "VENDU", venduLe: "28/04/2026 14:39", prixVente: 189.99, prixAchat: 115, marge: 74.99, nRetoursHistorique: 0 },
    { sku: "197604208193", gc: "197604208193", ref: "SAMSUNG GALAXY A26 5G NOIR 128 GO", brand: "SAMSUNG", dateAchat: "20/04/2026", statut: "VENDU", venduLe: "16/05/2026 17:13", prixVente: 180, prixAchat: 125, marge: 55, nRetoursHistorique: 0 },
    { sku: "197604208196", gc: "197604208196", ref: "APPLE IPHONE 13 MINI BLANC 128 GO", brand: "APPLE", dateAchat: "20/04/2026", statut: "VENDU", venduLe: "30/06/2026 18:06", prixVente: 279.99, prixAchat: 164, marge: 115.99, nRetoursHistorique: 0 },
    { sku: "197604208202", gc: "197604208202", ref: "SAMSUNG GALAXY Z FOLD7 BLEU NUIT 1000 GO", brand: "SAMSUNG", dateAchat: "20/04/2026", statut: "VENDU", venduLe: "27/04/2026 10:50", prixVente: 1099.99, prixAchat: 680, marge: 419.99, nRetoursHistorique: 0 },
    { sku: "197604208205", gc: "197604208205", ref: "APPLE IPHONE 16 PRO TITANE NOIR 128 GO", brand: "APPLE", dateAchat: "20/04/2026", statut: "VENDU", venduLe: "25/04/2026 16:41", prixVente: 789.99, prixAchat: 620, marge: 169.99, nRetoursHistorique: 0 },
    { sku: "197604208206", gc: "197604208206", ref: "APPLE IPHONE 15 PRO TITANE NOIR 128 GO", brand: "APPLE", dateAchat: "20/04/2026", statut: "VENDU", venduLe: "25/04/2026 14:09", prixVente: 609.99, prixAchat: 480, marge: 129.99, nRetoursHistorique: 0 },
    { sku: "197604208218", gc: "197604208218", ref: "APPLE IPHONE 13 PRO MAX VERT ALPIN 128 GO", brand: "APPLE", dateAchat: "20/04/2026", statut: "VENDU", venduLe: "20/06/2026 15:30", prixVente: 409.99, prixAchat: 300, marge: 109.99, nRetoursHistorique: 0 },
    { sku: "197604208219", gc: "197604208219", ref: "APPLE IPHONE 14 PLUS MINUIT 128 GO", brand: "APPLE", dateAchat: "20/04/2026", statut: "VENDU", venduLe: "23/04/2026 12:27", prixVente: 389.99, prixAchat: 240, marge: 149.99, nRetoursHistorique: 0 },
    { sku: "197604208243", gc: "197604208243", ref: "APPLE IPHONE 15 PRO TITANE NOIR 128 GO", brand: "APPLE", dateAchat: "20/04/2026", statut: "VENDU", venduLe: "18/05/2026 18:43", prixVente: 579.99, prixAchat: 440, marge: 139.99, nRetoursHistorique: 0 },
    { sku: "197604218249", gc: "197604218249", ref: "APPLE IPHONE 15 PRO MAX TITANE NOIR 256 GO", brand: "APPLE", dateAchat: "21/04/2026", statut: "RETOURNE_AVERIFIER", venduLe: null, prixVente: null, prixAchat: 460, marge: null, nRetoursHistorique: 1 },
    { sku: "197604218261", gc: "197604218261", ref: "APPLE IPHONE 14 PLUS MINUIT 256 GO", brand: "APPLE", dateAchat: "21/04/2026", statut: "VENDU", venduLe: "23/06/2026 18:37", prixVente: 429.99, prixAchat: 310, marge: 119.99, nRetoursHistorique: 0 },
    { sku: "197604228375", gc: "197604228375", ref: "APPLE IPHONE AIR BLEU CIEL 256 GO", brand: "APPLE", dateAchat: "22/04/2026", statut: "VENDU", venduLe: "11/05/2026 17:15", prixVente: 829.99, prixAchat: 590, marge: 239.99, nRetoursHistorique: 0 },
    { sku: "197604248526", gc: "197604248526", ref: "APPLE IPHONE 14 MINUIT 128 GO", brand: "APPLE", dateAchat: "24/04/2026", statut: "VENDU", venduLe: "04/06/2026 12:07", prixVente: 359.99, prixAchat: 250, marge: 109.99, nRetoursHistorique: 0 },
    { sku: "197604248531", gc: "197604248531", ref: "XIAOMI REDMI 14C NOIR 128 GO", brand: "XIAOMI", dateAchat: "24/04/2026", statut: "VENDU", venduLe: "15/05/2026 18:57", prixVente: 129.99, prixAchat: 60, marge: 69.99, nRetoursHistorique: 0 },
    { sku: "197604248769", gc: "197604248769", ref: "APPLE IPHONE 14 LUMIÈRE STELLAIRE 128 GO", brand: "APPLE", dateAchat: "24/04/2026", statut: "VENDU", venduLe: "08/06/2026 18:16", prixVente: 369.99, prixAchat: 240, marge: 129.99, nRetoursHistorique: 0 },
    { sku: "197604258797", gc: "197604258797", ref: "SAMSUNG GALAXY S21 5G PHANTOM VIOLET 128 GO", brand: "SAMSUNG", dateAchat: "25/04/2026", statut: "VENDU", venduLe: "02/05/2026 15:55", prixVente: 209.99, prixAchat: 130, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197604258798", gc: "197604258798", ref: "APPLE IPHONE 17 PRO ORANGE COSMIQUE 256 GO", brand: "APPLE", dateAchat: "25/04/2026", statut: "VENDU", venduLe: "15/06/2026 12:28", prixVente: 1189.99, prixAchat: 1050, marge: 139.99, nRetoursHistorique: 0 },
    { sku: "197604258808", gc: "197604258808", ref: "APPLE IPHONE 15 PLUS BLEU 128 GO", brand: "APPLE", dateAchat: "25/04/2026", statut: "VENDU", venduLe: "11/06/2026 14:41", prixVente: 519.99, prixAchat: 340, marge: 179.99, nRetoursHistorique: 0 },
    { sku: "197604288997", gc: "197604288997", ref: "OPPO FIND X3 NEO NOIR 256 GO", brand: "OPPO", dateAchat: "28/04/2026", statut: "VENDU", venduLe: "26/05/2026 09:56", prixVente: 179.99, prixAchat: 90, marge: 89.99, nRetoursHistorique: 0 },
    { sku: "197604309267", gc: "197604309267", ref: "APPLE IPHONE 15 PRO MAX TITANE NOIR 256 GO", brand: "APPLE", dateAchat: "30/04/2026", statut: "VENDU", venduLe: "12/05/2026 12:00", prixVente: 329.99, prixAchat: 470, marge: 209.99, nRetoursHistorique: 0 },
    { sku: "197604309299", gc: "197604309299", ref: "APPLE IPHONE 12 BLANC 64 GO", brand: "APPLE", dateAchat: "30/04/2026", statut: "VENDU", venduLe: "22/05/2026 18:56", prixVente: 189.99, prixAchat: 110, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197605029339", gc: "197605029339", ref: "XIAOMI 15 NOIR 512 GO", brand: "XIAOMI", dateAchat: "02/05/2026", statut: "VENDU", venduLe: "08/06/2026 10:54", prixVente: 469.99, prixAchat: 320, marge: 149.99, nRetoursHistorique: 0 },
    { sku: "197605049472", gc: "197605049472", ref: "APPLE IPHONE 13 PRO MAX OR 256 GO", brand: "APPLE", dateAchat: "04/05/2026", statut: "VENDU", venduLe: "30/06/2026 10:25", prixVente: 464.99, prixAchat: 320, marge: 144.99, nRetoursHistorique: 0 },
    { sku: "197605059475", gc: "197605059475", ref: "SAMSUNG GALAXY A17 5G NOIR 128 GO", brand: "SAMSUNG", dateAchat: "05/05/2026", statut: "VENDU", venduLe: "30/06/2026 15:35", prixVente: 159.99, prixAchat: 93, marge: 66.99, nRetoursHistorique: 0 },
    { sku: "197605059478", gc: "197605059478", ref: "APPLE IPHONE 13 PRO VERT ALPIN 128 GO", brand: "APPLE", dateAchat: "05/05/2026", statut: "VENDU", venduLe: "25/06/2026 09:56", prixVente: 389.99, prixAchat: 158, marge: 231.99, nRetoursHistorique: 0 },
    { sku: "197605059613", gc: "197605059613", ref: "DOOGEE S88 PLUS NOIR 128 GO", brand: "AUTRE", dateAchat: "05/05/2026", statut: "VENDU", venduLe: "19/05/2026 10:15", prixVente: 79.99, prixAchat: 40, marge: 39.99, nRetoursHistorique: 0 },
    { sku: "197605069638", gc: "197605069638", ref: "APPLE IPHONE 15 PRO MAX TITANE NATUREL 256 GO", brand: "APPLE", dateAchat: "06/05/2026", statut: "VENDU", venduLe: "09/06/2026 09:11", prixVente: 576, prixAchat: 250, marge: 326, nRetoursHistorique: 1 },
    { sku: "197605069749", gc: "197605069749", ref: "APPLE IPHONE 14 PRO MAX OR 128 GO", brand: "APPLE", dateAchat: "06/05/2026", statut: "VENDU", venduLe: "01/07/2026 12:00", prixVente: 509.99, prixAchat: 370, marge: 139.99, nRetoursHistorique: 0 },
    { sku: "197605089873", gc: "197605089873", ref: "XIAOMI 14T PRO NOIR TITANE 512 GO", brand: "XIAOMI", dateAchat: "08/05/2026", statut: "VENDU", venduLe: "12/05/2026 15:07", prixVente: 329.99, prixAchat: 243, marge: 86.99, nRetoursHistorique: 0 },
    { sku: "197605089876", gc: "197605089876", ref: "APPLE IPHONE 11 NOIR 64 GO", brand: "APPLE", dateAchat: "08/05/2026", statut: "VENDU", venduLe: "21/05/2026 18:01", prixVente: 159.99, prixAchat: 80, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197605090059", gc: "197605090059", ref: "APPLE IPHONE 17 PRO MAX BLEU INTENSE 256 GO", brand: "APPLE", dateAchat: "09/05/2026", statut: "VENDU", venduLe: "09/06/2026 17:00", prixVente: 1309.99, prixAchat: 1100, marge: 209.99, nRetoursHistorique: 0 },
    { sku: "197605099937", gc: "197605099937", ref: "SAMSUNG GALAXY A53 5G BLANC 128 GO", brand: "SAMSUNG", dateAchat: "09/05/2026", statut: "VENDU", venduLe: "30/05/2026 11:28", prixVente: 161.99, prixAchat: 103, marge: 58.99, nRetoursHistorique: 0 },
    { sku: "197605099942", gc: "197605099942", ref: "SAMSUNG GALAXY A20E NOIR 32 GO", brand: "SAMSUNG", dateAchat: "09/05/2026", statut: "VENDU", venduLe: "01/07/2026 14:39", prixVente: 79.99, prixAchat: 30, marge: 49.99, nRetoursHistorique: 0 },
    { sku: "197605099969", gc: "197605099969", ref: "APPLE IPHONE 13 MINUIT 128 GO", brand: "APPLE", dateAchat: "09/05/2026", statut: "VENDU", venduLe: "06/06/2026 14:33", prixVente: 269.99, prixAchat: 100, marge: 169.99, nRetoursHistorique: 0 },
    { sku: "197605110147", gc: "197605110147", ref: "XIAOMI REDMI NOTE 14 BLANC 128 GO", brand: "XIAOMI", dateAchat: "11/05/2026", statut: "VENDU", venduLe: "22/05/2026 18:56", prixVente: 149.99, prixAchat: 85, marge: 64.99, nRetoursHistorique: 0 },
    { sku: "197605110149", gc: "197605110149", ref: "SAMSUNG GALAXY A25 5G NOIR 128 GO", brand: "SAMSUNG", dateAchat: "11/05/2026", statut: "VENDU", venduLe: "02/06/2026 15:13", prixVente: 164.99, prixAchat: 100, marge: 64.99, nRetoursHistorique: 0 },
    { sku: "197605120356", gc: "197605120356", ref: "APPLE IPHONE 13 PRO MAX ARGENT 128 GO", brand: "APPLE", dateAchat: "12/05/2026", statut: "VENDU", venduLe: "27/06/2026 14:14", prixVente: 415, prixAchat: 340, marge: 75, nRetoursHistorique: 0 },
    { sku: "197605120379", gc: "197605120379", ref: "APPLE IPHONE 13 BLEU 128 GO", brand: "APPLE", dateAchat: "12/05/2026", statut: "VENDU", venduLe: "27/06/2026 09:50", prixVente: 251.99, prixAchat: 120, marge: 131.99, nRetoursHistorique: 0 },
    { sku: "197605130395", gc: "197605130395", ref: "APPLE IPHONE 13 BLANC 128 GO", brand: "APPLE", dateAchat: "13/05/2026", statut: "VENDU", venduLe: "17/06/2026 14:22", prixVente: 279.99, prixAchat: 170, marge: 109.99, nRetoursHistorique: 0 },
    { sku: "197605150778", gc: "197605150778", ref: "APPLE IPHONE 16 PRO MAX TITANE NOIR 256 GO", brand: "APPLE", dateAchat: "15/05/2026", statut: "VENDU", venduLe: "29/05/2026 17:29", prixVente: 700, prixAchat: 700, marge: 0, nRetoursHistorique: 0 },
    { sku: "197605150864", gc: "197605150864", ref: "SAMSUNG GALAXY S23 VERT 128 GO", brand: "SAMSUNG", dateAchat: "15/05/2026", statut: "VENDU", venduLe: "16/05/2026 18:58", prixVente: 339.99, prixAchat: 200, marge: 139.99, nRetoursHistorique: 0 },
    { sku: "197605160900", gc: "197605160900", ref: "APPLE IPHONE 15 PRO TITANE NATUREL 128 GO", brand: "APPLE", dateAchat: "16/05/2026", statut: "RETOURNE_AVERIFIER", venduLe: null, prixVente: null, prixAchat: 480, marge: null, nRetoursHistorique: 2 },
    { sku: "197605181224", gc: "197605181224", ref: "SAMSUNG GALAXY A20E NOIR 32 GO", brand: "SAMSUNG", dateAchat: "18/05/2026", statut: "VENDU", venduLe: "13/06/2026 12:48", prixVente: 69.99, prixAchat: 35, marge: 34.99, nRetoursHistorique: 0 },
    { sku: "197605181226", gc: "197605181226", ref: "APPLE IPHONE 15 ROSE 128 GO", brand: "APPLE", dateAchat: "18/05/2026", statut: "VENDU", venduLe: "09/06/2026 13:14", prixVente: 464.99, prixAchat: 330, marge: 134.99, nRetoursHistorique: 0 },
    { sku: "197605181243", gc: "197605181243", ref: "APPLE IPHONE 15 NOIR 128 GO", brand: "APPLE", dateAchat: "18/05/2026", statut: "VENDU", venduLe: "27/06/2026 16:20", prixVente: 469.99, prixAchat: 340, marge: 129.99, nRetoursHistorique: 1 },
    { sku: "197605191337", gc: "197605191337", ref: "APPLE IPHONE 12 PRO GRAPHITE 128 GO", brand: "APPLE", dateAchat: "19/05/2026", statut: "VENDU", venduLe: "01/06/2026 12:18", prixVente: 274.99, prixAchat: 100, marge: 174.99, nRetoursHistorique: 0 },
    { sku: "197605201341", gc: "197605201341", ref: "APPLE IPHONE 16E NOIR 128 GO", brand: "APPLE", dateAchat: "20/05/2026", statut: "VENDU", venduLe: "03/06/2026 16:46", prixVente: 469.99, prixAchat: 220, marge: 249.99, nRetoursHistorique: 0 },
    { sku: "197605211356", gc: "197605211356", ref: "APPLE IPHONE 12 MINI ROUGE 64 GO", brand: "APPLE", dateAchat: "21/05/2026", statut: "VENDU", venduLe: "13/06/2026 17:07", prixVente: 199.99, prixAchat: 100, marge: 99.99, nRetoursHistorique: 0 },
    { sku: "197605221379", gc: "197605221379", ref: "APPLE IPHONE 15 PRO MAX TITANE NATUREL 256 GO", brand: "APPLE", dateAchat: "22/05/2026", statut: "VENDU", venduLe: "01/06/2026 17:53", prixVente: 679.99, prixAchat: 600, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197605221380", gc: "197605221380", ref: "XIAOMI REDMI NOTE 14 NOIR 256 GO", brand: "XIAOMI", dateAchat: "22/05/2026", statut: "VENDU", venduLe: "20/06/2026 17:06", prixVente: 169.99, prixAchat: 82, marge: 87.99, nRetoursHistorique: 0 },
    { sku: "197605231542", gc: "197605231542", ref: "APPLE IPHONE 11 ROUGE 64 GO", brand: "APPLE", dateAchat: "23/05/2026", statut: "VENDU", venduLe: "01/06/2026 16:53", prixVente: 159.99, prixAchat: 110, marge: 49.99, nRetoursHistorique: 0 },
    { sku: "197605231571", gc: "197605231571", ref: "SAMSUNG GALAXY S23 ULTRA VERT 512 GO", brand: "SAMSUNG", dateAchat: "23/05/2026", statut: "RETOURNE_AVERIFIER", venduLe: null, prixVente: null, prixAchat: 280, marge: null, nRetoursHistorique: 1 },
    { sku: "197605262242", gc: "197605262242", ref: "APPLE IPHONE 16 NOIR 128 GO", brand: "APPLE", dateAchat: "26/05/2026", statut: "VENDU", venduLe: "27/05/2026 19:03", prixVente: 649.99, prixAchat: 450, marge: 199.99, nRetoursHistorique: 0 },
    { sku: "197605272328", gc: "197605272328", ref: "APPLE IPHONE 12 PRO BLEU PACIFIQUE 128 GO", brand: "APPLE", dateAchat: "27/05/2026", statut: "VENDU", venduLe: "23/06/2026 18:27", prixVente: 259.99, prixAchat: 100, marge: 159.99, nRetoursHistorique: 0 },
    { sku: "197605282329", gc: "197605282329", ref: "SAMSUNG GALAXY S23 ULTRA NOIR 256 GO", brand: "SAMSUNG", dateAchat: "28/05/2026", statut: "VENDU", venduLe: "22/06/2026 12:15", prixVente: 989.99, prixAchat: 750, marge: 239.99, nRetoursHistorique: 0 },
    { sku: "197605292370", gc: "197605292370", ref: "XIAOMI REDMI 14C NOIR 4 GO", brand: "XIAOMI", dateAchat: "29/05/2026", statut: "VENDU", venduLe: "11/06/2026 12:15", prixVente: 109.99, prixAchat: 50, marge: 59.99, nRetoursHistorique: 0 },
    { sku: "197606037072", gc: "197606037072", ref: "APPLE IPHONE 11 NOIR 128 GO", brand: "APPLE", dateAchat: "03/06/2026", statut: "VENDU", venduLe: "24/06/2026 13:54", prixVente: 169.99, prixAchat: 90, marge: 79.99, nRetoursHistorique: 0 },
    { sku: "197606047197", gc: "197606047197", ref: "APPLE IPHONE 14 BLEU 128 GO", brand: "APPLE", dateAchat: "04/06/2026", statut: "RETOURNE_AVERIFIER", venduLe: null, prixVente: null, prixAchat: 270, marge: null, nRetoursHistorique: 1 },
    { sku: "197606047201", gc: "197606047201", ref: "APPLE IPHONE 13 BLEU 128 GO", brand: "APPLE", dateAchat: "04/06/2026", statut: "VENDU", venduLe: "17/06/2026 16:42", prixVente: 299.99, prixAchat: 180, marge: 119.99, nRetoursHistorique: 0 },
    { sku: "197606057229", gc: "197606057229", ref: "APPLE IPHONE 15 PRO TITANE NOIR 512 GO", brand: "APPLE", dateAchat: "05/06/2026", statut: "VENDU", venduLe: "05/06/2026 16:52", prixVente: 699.99, prixAchat: 520, marge: 179.99, nRetoursHistorique: 0 },
    { sku: "197606057232", gc: "197606057232", ref: "APPLE IPHONE 14 PRO VIOLET INTENSE 128 GO", brand: "APPLE", dateAchat: "05/06/2026", statut: "VENDU", venduLe: "12/06/2026 13:21", prixVente: 539.99, prixAchat: 350, marge: 189.99, nRetoursHistorique: 0 },
    { sku: "197606057244", gc: "197606057244", ref: "APPLE IPHONE 12 MAUVE 128 GO", brand: "APPLE", dateAchat: "05/06/2026", statut: "VENDU", venduLe: "05/06/2026 18:47", prixVente: 209.99, prixAchat: 170, marge: 39.99, nRetoursHistorique: 0 },
    { sku: "197606057248", gc: "197606057248", ref: "DORO 6880 NOIR", brand: "AUTRE", dateAchat: "05/06/2026", statut: "VENDU", venduLe: "18/06/2026 11:42", prixVente: 54.99, prixAchat: 33.6, marge: 21.39, nRetoursHistorique: 0 },
    { sku: "197606097496", gc: "197606097496", ref: "TELEPHONE BARBIE", brand: "AUTRE", dateAchat: "09/06/2026", statut: "VENDU", venduLe: "01/07/2026 14:26", prixVente: 29.99, prixAchat: 10, marge: 19.99, nRetoursHistorique: 0 },
    { sku: "197606097524", gc: "197606097524", ref: "XIAOMI REDMI NOTE 13 NOIR 128 GO", brand: "XIAOMI", dateAchat: "09/06/2026", statut: "VENDU", venduLe: "27/06/2026 13:31", prixVente: 139.99, prixAchat: 80, marge: 59.99, nRetoursHistorique: 0 },
    { sku: "197606097526", gc: "197606097526", ref: "XIAOMI REDMI 15C VERT 128 GO", brand: "XIAOMI", dateAchat: "09/06/2026", statut: "VENDU", venduLe: "29/06/2026 18:11", prixVente: 119.99, prixAchat: 60, marge: 59.99, nRetoursHistorique: 0 },
    { sku: "197606107539", gc: "197606107539", ref: "APPLE IPHONE 15 NOIR 128 GO", brand: "APPLE", dateAchat: "10/06/2026", statut: "RETOURNE_AVERIFIER", venduLe: null, prixVente: null, prixAchat: 350, marge: null, nRetoursHistorique: 1 },
    { sku: "197606127622", gc: "197606127622", ref: "SAMSUNG GALAXY S23 FE GRAPHITE 128 GO", brand: "SAMSUNG", dateAchat: "12/06/2026", statut: "RETOURNE_AVERIFIER", venduLe: null, prixVente: null, prixAchat: 150, marge: null, nRetoursHistorique: 2 },
    { sku: "197606127714", gc: "197606127714", ref: "APPLE IPHONE 13 PRO BLEU ALPIN 128 GO", brand: "APPLE", dateAchat: "12/06/2026", statut: "RETOURNE_AVERIFIER", venduLe: null, prixVente: null, prixAchat: 231.48, marge: null, nRetoursHistorique: 1 },
    { sku: "197606157938", gc: "197606157938", ref: "APPLE IPHONE 13 PRO MAX BLEU ALPIN 128 GO", brand: "APPLE", dateAchat: "15/06/2026", statut: "RETOURNE_AVERIFIER", venduLe: null, prixVente: null, prixAchat: 291, marge: null, nRetoursHistorique: 1 },
    { sku: "197606157939", gc: "197606157939", ref: "APPLE IPHONE 14 MAUVE 128 GO", brand: "APPLE", dateAchat: "15/06/2026", statut: "VENDU", venduLe: "20/06/2026 14:53", prixVente: 379.99, prixAchat: 250, marge: 129.99, nRetoursHistorique: 0 },
    { sku: "197606157941", gc: "197606157941", ref: "APPLE IPHONE 14 PRO NOIR SIDÉRAL 128 GO", brand: "APPLE", dateAchat: "15/06/2026", statut: "VENDU", venduLe: "30/06/2026 12:14", prixVente: 499.99, prixAchat: 326, marge: 173.99, nRetoursHistorique: 0 },
    { sku: "197606208409", gc: "197606208409", ref: "XIAOMI REDMI NOTE 12 PRO 5G BLEU CIEL 128 GO", brand: "XIAOMI", dateAchat: "20/06/2026", statut: "VENDU", venduLe: "27/06/2026 18:45", prixVente: 149.99, prixAchat: 100, marge: 49.99, nRetoursHistorique: 0 },
    { sku: "197606248633", gc: "197606248633", ref: "APPLE IPHONE 15 ROSE 128 GO", brand: "APPLE", dateAchat: "24/06/2026", statut: "VENDU", venduLe: "26/06/2026 11:11", prixVente: 479.99, prixAchat: 350, marge: 129.99, nRetoursHistorique: 0 },
    { sku: "197606248654", gc: "197606248654", ref: "SAMSUNG GALAXY A17 BLEU 128 GO", brand: "SAMSUNG", dateAchat: "24/06/2026", statut: "VENDU", venduLe: "01/07/2026 11:16", prixVente: 169.99, prixAchat: 120, marge: 49.99, nRetoursHistorique: 0 },
    { sku: "197603266273", gc: "197603266273", ref: "APPLE IPHONE 13 NOIR 128 GO", brand: "APPLE", dateAchat: "26/03/2026", statut: "VENDU", venduLe: "02/07/2026 11:22", prixVente: 274.99, prixAchat: 190.0, marge: 84.99, nRetoursHistorique: 0 },
    { sku: "197512293138", gc: "197512293138", ref: "APPLE IPHONE 11 PRO MAX OR 64 GO", brand: "APPLE", dateAchat: "29/12/2025", statut: "VENDU", venduLe: "02/07/2026 13:41", prixVente: 229.99, prixAchat: 159.84, marge: 70.15, nRetoursHistorique: 0 },
    { sku: "197606137742", gc: "197606137742", ref: "APPLE IPHONE 15 PRO MAX TITANE NOIR 256 GO", brand: "APPLE", dateAchat: "13/06/2026", statut: "VENDU", venduLe: "02/07/2026 17:10", prixVente: 679.99, prixAchat: 580.0, marge: 99.99, nRetoursHistorique: 0 },
    { sku: "197606278877", gc: "197606278877", ref: "APPLE IPHONE 15 PLUS NOIR 128 GO", brand: "APPLE", dateAchat: "27/06/2026", statut: "VENDU", venduLe: "02/07/2026 17:28", prixVente: 479.99, prixAchat: 350.0, marge: 129.99, nRetoursHistorique: 0 },
    { sku: "197605049415", gc: "197605049415", ref: "SAMSUNG GALAXY A16 5G BLEU NUIT 128 GO", brand: "SAMSUNG", dateAchat: "04/05/2026", statut: "VENDU", venduLe: "03/07/2026 12:04", prixVente: 129.99, prixAchat: 70.0, marge: 59.99, nRetoursHistorique: 0 },
    { sku: "197606157993", gc: "197606157993", ref: "APPLE IPHONE 15 PRO TITANE BLEU 128 GO", brand: "APPLE", dateAchat: "15/06/2026", statut: "VENDU", venduLe: "03/07/2026 18:01", prixVente: 559.99, prixAchat: 500.0, marge: 59.99, nRetoursHistorique: 0 },
    { sku: "197601249191", gc: "197601249191", ref: "APPLE IPHONE 14 PRO MAX VIOLET INTENSE 512 GO", brand: "APPLE", dateAchat: "24/01/2026", statut: "VENDU", venduLe: "03/07/2026 18:06", prixVente: 559.99, prixAchat: 460.0, marge: 99.99, nRetoursHistorique: 0 },
    { sku: "197606157992", gc: "197606157992", ref: "APPLE IPHONE 17 PRO MAX ORANGE COSMIQUE 256 GO", brand: "APPLE", dateAchat: "15/06/2026", statut: "VENDU", venduLe: "03/07/2026 19:10", prixVente: 1249.99, prixAchat: 1100.0, marge: 149.99, nRetoursHistorique: 0 },
    { sku: "197605029354", gc: "197605029354", ref: "APPLE IPHONE 14 PRO MAX NOIR SIDERAL 128 GO", brand: "APPLE", dateAchat: "02/05/2026", statut: "VENDU", venduLe: "04/07/2026 10:38", prixVente: 519.99, prixAchat: 350.0, marge: 169.99, nRetoursHistorique: 0 },
    { sku: "197602071298", gc: "197602071298", ref: "SAMSUNG GALAXY A12 NOIR 64 GO", brand: "SAMSUNG", dateAchat: "07/02/2026", statut: "VENDU", venduLe: "04/07/2026 10:58", prixVente: 84.99, prixAchat: 50.0, marge: 34.99, nRetoursHistorique: 0 },
    { sku: "197601065270", gc: "197601065270", ref: "SAMSUNG GALAXY A40 NOIR 64 GO", brand: "SAMSUNG", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "04/07/2026 14:12", prixVente: 79.99, prixAchat: 60.0, marge: 19.99, nRetoursHistorique: 0 },
    { sku: "197606127622", gc: "197606127622", ref: "SAMSUNG GALAXY S23 FE GRAPHITE 128 GO", brand: "SAMSUNG", dateAchat: "12/06/2026", statut: "VENDU", venduLe: "04/07/2026 15:17", prixVente: 269.99, prixAchat: 150.0, marge: 119.99, nRetoursHistorique: 0 },
    { sku: "197601065264", gc: "197601065264", ref: "REDMI REDMI A5 MIDNIGHT BLACK 64 GO", brand: "XIAOMI", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "04/07/2026 16:20", prixVente: 89.99, prixAchat: 69.0, marge: 20.99, nRetoursHistorique: 0 },
    { sku: "197606087375", gc: "197606087375", ref: "APPLE IPHONE 13 PRO MAX BLEU ALPIN 128 GO", brand: "APPLE", dateAchat: "08/06/2026", statut: "VENDU", venduLe: "04/07/2026 17:42", prixVente: 394.99, prixAchat: 280.0, marge: 114.99, nRetoursHistorique: 0 },
    // 8 nouvelles ventes du 08/07 (Journal des ventes détaillé du 06 au 07/07, famille TLCE uniquement) —
    // total vérifié contre le récapitulatif officiel du 01 au 07/07 (delta net des 2 jours = +6 ventes nettes,
    // +1 580,14€ de CA net, +501,14€ de marge nette, identique au calcul ligne à ligne ci-dessous).
    { sku: "197603236082", gc: "197603236082", ref: "SAMSUNG GALAXY A17 5G NOIR 128 GO", brand: "SAMSUNG", dateAchat: "23/03/2026", statut: "VENDU", venduLe: "06/07/2026 11:41", prixVente: 159.99, prixAchat: 85.0, marge: 74.99, nRetoursHistorique: 0 },
    { sku: "197601065288", gc: "197601065288", ref: "APPLE IPHONE 12 PRO GRAPHITE 256 GO", brand: "APPLE", dateAchat: "06/01/2026", statut: "VENDU", venduLe: "06/07/2026 14:24", prixVente: 285.19, prixAchat: 285.0, marge: 0.19, nRetoursHistorique: 0 },
    { sku: "197512201882", gc: "197512201882", ref: "APPLE IPHONE 11 PRO VERT NUIT 64 GO", brand: "APPLE", dateAchat: "20/12/2025", statut: "VENDU", venduLe: "06/07/2026 15:28", prixVente: 134.99, prixAchat: 140.0, marge: -5.01, nRetoursHistorique: 0 },
    { sku: "197606248634", gc: "197606248634", ref: "HONOR 200 PRO MOONLIGHT WHITE 512 GO", brand: "HONOR", dateAchat: "24/06/2026", statut: "VENDU", venduLe: "06/07/2026 16:52", prixVente: 279.99, prixAchat: 150.0, marge: 129.99, nRetoursHistorique: 0 },
    { sku: "197602071288", gc: "197602071288", ref: "SAMSUNG GALAXY A16 BLEU NUIT 128 GO", brand: "SAMSUNG", dateAchat: "07/02/2026", statut: "VENDU", venduLe: "06/07/2026 18:32", prixVente: 129.99, prixAchat: 99.0, marge: 30.99, nRetoursHistorique: 0 },
    { sku: "197601279459", gc: "197601279459", ref: "SAMSUNG GALAXY A20E BLEU 32 GO", brand: "SAMSUNG", dateAchat: "27/01/2026", statut: "VENDU", venduLe: "07/07/2026 10:01", prixVente: 59.99, prixAchat: 40.0, marge: 19.99, nRetoursHistorique: 0 },
    { sku: "197604258774", gc: "197604258774", ref: "APPLE IPHONE 13 PRO MAX GRAPHITE 128 GO", brand: "APPLE", dateAchat: "25/04/2026", statut: "VENDU", venduLe: "07/07/2026 12:08", prixVente: 399.99, prixAchat: 170.0, marge: 229.99, nRetoursHistorique: 0 },
    { sku: "197606157940", gc: "197606157940", ref: "APPLE IPHONE 15 ROSE 128 GO", brand: "APPLE", dateAchat: "15/06/2026", statut: "VENDU", venduLe: "07/07/2026 18:25", prixVente: 489.99, prixAchat: 380.0, marge: 109.99, nRetoursHistorique: 0 },
];
// ── DÉTAIL DES RETOURS (ajouté 02/07, à la demande du manager) ─────────────────────────────────
// Les 52 vrais retours de la période (Liste_des_retours.pdf, mis à jour 06/07 avec le retour du 02/07), un par
// transaction (pas agrégés par produit comme RETOURS_PRODUITS) : SKU/gencode, date/heure réelle du retour, motif, note terrain de l'équipe.
// Permet de retrouver le retour exact d'un SKU donné, ce que les agrégats ne permettaient pas.
const RETOURS_DETAIL = [
    { sku: "197601065288", gc: "197601065288", ref: "APPLE IPHONE 12 PRO GRAPHITE 256 GO", brand: "APPLE", dateRetour: "31/01/2026 13:04", motif: "RETR/R", note: "haut parleur un peu fatigué", prixVente: 354.99, prixAchat: 285, marge: 69.99 },
    { sku: "197601065320", gc: "197601065320", ref: "APPLE IPHONE 12 PRO GRAPHITE 128 GO", brand: "APPLE", dateRetour: "10/02/2026 17:04", motif: "DEFE/E", note: "ecran qui se decolle", prixVente: 319.99, prixAchat: 200, marge: 119.99 },
    { sku: "197512201947", gc: "197512201947", ref: "XIAOMI REDMI 10C BLEU OCÉAN 128 GO", brand: "XIAOMI", dateRetour: "11/02/2026 10:44", motif: "RETR/R", note: "retract", prixVente: 89.99, prixAchat: 45, marge: 44.99 },
    { sku: "197601178084", gc: "197601178084", ref: "APPLE IPHONE 14 PRO NOIR SIDÉRAL 128 GO", brand: "APPLE", dateRetour: "12/02/2026 17:04", motif: "RETR/R", note: "trompé de modele donc echange", prixVente: 569.99, prixAchat: 400, marge: 169.99 },
    { sku: "197601238775", gc: "197601238775", ref: "APPLE IPHONE 15 PRO TITANE NOIR 128 GO", brand: "APPLE", dateRetour: "13/02/2026 19:22", motif: "RETR/R", note: "erreur caisse", prixVente: 669.99, prixAchat: 550, marge: 119.99 },
    { sku: "197512161059", gc: "197512161059", ref: "APPLE IPHONE 13 BLEU 128 GO", brand: "APPLE", dateRetour: "14/02/2026 18:12", motif: "DEFE/E", note: "ne lit pas les cartes sim", prixVente: 329.99, prixAchat: 175, marge: 154.99 },
    { sku: "197512293135", gc: "197512293135", ref: "APPLE IPHONE 11 NOIR 128 GO", brand: "APPLE", dateRetour: "25/02/2026 18:11", motif: "RETR/R", note: "", prixVente: 189.99, prixAchat: 135, marge: 54.99 },
    { sku: "197601065306", gc: "197601065306", ref: "APPLE IPHONE 15 BLEU 128 GO", brand: "APPLE", dateRetour: "25/02/2026 18:25", motif: "RETR/E", note: "blacklister", prixVente: 529.99, prixAchat: 360, marge: 169.99 },
    { sku: "197512191825", gc: "197512191825", ref: "APPLE IPHONE 15 BLEU 128 GO", brand: "APPLE", dateRetour: "02/03/2026 18:06", motif: "RETR/R", note: "telephone blacklisté", prixVente: 479.99, prixAchat: 420, marge: 59.99 },
    { sku: "197601106324", gc: "197601106324", ref: "SAMSUNG GALAXY S23 ULTRA NOIR 256 GO", brand: "SAMSUNG", dateRetour: "14/03/2026 13:38", motif: "RETR/R", note: "retour ecran pas d'originie", prixVente: 469.99, prixAchat: 400, marge: 69.99 },
    { sku: "197601065316", gc: "197601065316", ref: "SAMSUNG GALAXY S20 FE BLEU 128 GO", brand: "SAMSUNG", dateRetour: "18/03/2026 18:43", motif: "RETR/E", note: "ecran defectueux", prixVente: 169.99, prixAchat: 130, marge: 39.99 },
    { sku: "197601065293", gc: "197601065293", ref: "APPLE IPHONE XR NOIR 64 GO", brand: "APPLE", dateRetour: "20/03/2026 17:47", motif: "RETR/R", note: "RETOUR CLIENT", prixVente: 109.99, prixAchat: 115, marge: -5.01 },
    { sku: "197512150795", gc: "197512150795", ref: "SAMSUNG GALAXY Z FLIP4 NOIR 128 GO", brand: "SAMSUNG", dateRetour: "24/03/2026 10:07", motif: "RETR/E", note: "tel americain donc ne reconnait pas la sim du client", prixVente: 249.99, prixAchat: 150, marge: 99.99 },
    { sku: "197512293136", gc: "197512293136", ref: "APPLE IPHONE 11 NOIR 64 GO", brand: "APPLE", dateRetour: "24/03/2026 16:27", motif: "RETR/E", note: "ne conviens pas", prixVente: 159.99, prixAchat: 123.12, marge: 36.87 },
    { sku: "197512201952", gc: "197512201952", ref: "SAMSUNG GALAXY A05 NOIR 64 GO", brand: "SAMSUNG", dateRetour: "28/03/2026 17:36", motif: "RETR/R", note: "CHANGEMENT D'AVIS", prixVente: 89.99, prixAchat: 80, marge: 9.99 },
    { sku: "197601065500", gc: "197601065500", ref: "HUAWEI P20 LITE NOIR MINUIT 64 GO", brand: "HUAWEI", dateRetour: "08/04/2026 11:38", motif: "DEFE/R", note: "ne recoit pas les appels", prixVente: 89.99, prixAchat: 35, marge: 54.99 },
    { sku: "197601299675", gc: "197601299675", ref: "SAMSUNG GALAXY Z FLIP7 BLEU NUIT 512 GO", brand: "SAMSUNG", dateRetour: "09/04/2026 18:33", motif: "RETR/E", note: "", prixVente: 700, prixAchat: 524, marge: 176 },
    { sku: "197601146776", gc: "197601146776", ref: "XIAOMI REDMI 12C GRIS GRAPHITE 32 GO", brand: "XIAOMI", dateRetour: "18/04/2026 15:15", motif: "RETR/R", note: "pas assez de giga", prixVente: 99.99, prixAchat: 48.35, marge: 51.64 },
    { sku: "197601249191", gc: "197601249191", ref: "APPLE IPHONE 14 PRO MAX VIOLET INTENSE 512 GO", brand: "APPLE", dateRetour: "02/05/2026 15:55", motif: "RETR/E", note: "", prixVente: 600, prixAchat: 460, marge: 140 },
    { sku: "197603125360", gc: "197603125360", ref: "APPLE IPHONE 16 PRO TITANE NATUREL 128 GO", brand: "APPLE", dateRetour: "06/05/2026 16:11", motif: "RETR/E", note: "batterie qui baisse vite apparament mais caprice de star je pense", prixVente: 804.99, prixAchat: 550, marge: 254.99 },
    { sku: "197602111790", gc: "197602111790", ref: "SAMSUNG GALAXY A53 5G BLANC 128 GO", brand: "SAMSUNG", dateRetour: "09/05/2026 10:17", motif: "RETR/R", note: "Le client a change d'avis", prixVente: 179.99, prixAchat: 90, marge: 89.99 },
    { sku: "197602071285", gc: "197602071285", ref: "SAMSUNG GALAXY A53 5G NOIR 128 GO", brand: "SAMSUNG", dateRetour: "09/05/2026 15:57", motif: "RETR/R", note: "ne plait pas", prixVente: 179.99, prixAchat: 89, marge: 90.99 },
    { sku: "197601248972", gc: "197601248972", ref: "XIAOMI REDMI A2 BLEU 32 GO", brand: "XIAOMI", dateRetour: "15/05/2026 11:57", motif: "RETR/R", note: "lent", prixVente: 74.99, prixAchat: 20, marge: 54.99 },
    { sku: "197604178044", gc: "197604178044", ref: "APPLE IPHONE 14 PRO VIOLET INTENSE 128 GO", brand: "APPLE", dateRetour: "16/05/2026 11:00", motif: "RETR/E", note: "Ecran", prixVente: 489.99, prixAchat: 330, marge: 159.99 },
    { sku: "197602071296", gc: "197602071296", ref: "SAMSUNG GALAXY A52S 5G NOIR 128 GO", brand: "SAMSUNG", dateRetour: "16/05/2026 16:32", motif: "RETR/E", note: "ne plait pas", prixVente: 149.99, prixAchat: 78, marge: 71.99 },
    { sku: "197601065316", gc: "197601065316", ref: "SAMSUNG GALAXY S20 FE BLEU 128 GO", brand: "SAMSUNG", dateRetour: "19/05/2026 09:41", motif: "RETR/R", note: "", prixVente: 169.99, prixAchat: 130, marge: 39.99 },
    { sku: "197605160900", gc: "197605160900", ref: "APPLE IPHONE 15 PRO TITANE NATUREL 128 GO", brand: "APPLE", dateRetour: "19/05/2026 10:04", motif: "RETR/E", note: "tache noir appareil photo avant arriere", prixVente: 549.99, prixAchat: 480, marge: 69.99 },
    { sku: "197604016688", gc: "197604016688", ref: "SAMSUNG GALAXY S25 ULTRA NOIR ABSOLU TITANE 512 GO", brand: "SAMSUNG", dateRetour: "22/05/2026 12:08", motif: "RETR/E", note: "Leger bug sur le téléphone", prixVente: 759.99, prixAchat: 550, marge: 209.99 },
    { sku: "197601310061", gc: "197601310061", ref: "APPLE IPHONE XR NOIR 64 GO", brand: "APPLE", dateRetour: "22/05/2026 15:28", motif: "RETR/R", note: "Son", prixVente: 144.99, prixAchat: 20, marge: 124.99 },
    { sku: "197512222556", gc: "197512222556", ref: "OPPO RENO 7 5G JAUNE", brand: "OPPO", dateRetour: "27/05/2026 16:58", motif: "RETR/R", note: "", prixVente: 169.99, prixAchat: 60, marge: 109.99 },
    { sku: "197604218249", gc: "197604218249", ref: "APPLE IPHONE 15 PRO MAX TITANE NOIR 256 GO", brand: "APPLE", dateRetour: "29/05/2026 17:29", motif: "RETR/E", note: "", prixVente: 600, prixAchat: 460, marge: 140 },
    { sku: "197603125360", gc: "197603125360", ref: "APPLE IPHONE 16 PRO TITANE NATUREL 128 GO", brand: "APPLE", dateRetour: "03/06/2026 17:30", motif: "RETR/R", note: "", prixVente: 749.99, prixAchat: 550, marge: 199.99 },
    { sku: "197601299868", gc: "197601299868", ref: "OPPO RENO 2 Z NOIR 128 GO", brand: "OPPO", dateRetour: "03/06/2026 18:03", motif: "DEFE/E", note: "appel qui fonctionne pas", prixVente: 94.99, prixAchat: 50, marge: 44.99 },
    { sku: "197605160900", gc: "197605160900", ref: "APPLE IPHONE 15 PRO TITANE NATUREL 128 GO", brand: "APPLE", dateRetour: "04/06/2026 13:53", motif: "DEFE/E", note: "default camera", prixVente: 540, prixAchat: 480, marge: 60 },
    { sku: "197605069638", gc: "197605069638", ref: "APPLE IPHONE 15 PRO MAX TITANE NATUREL 256 GO", brand: "APPLE", dateRetour: "06/06/2026 08:36", motif: "RETR/R", note: "", prixVente: 583.49, prixAchat: 250, marge: 333.49 },
    { sku: "197601208353", gc: "197601208353", ref: "APPLE IPHONE 14 MAUVE 128 GO", brand: "APPLE", dateRetour: "08/06/2026 16:01", motif: "DEFE/E", note: "batterie ne tient pas et bug du telephone", prixVente: 404.99, prixAchat: 250, marge: 154.99 },
    { sku: "197604178044", gc: "197604178044", ref: "APPLE IPHONE 14 PRO VIOLET INTENSE 128 GO", brand: "APPLE", dateRetour: "11/06/2026 14:41", motif: "RETR/E", note: "batterie mauvaise qualité ?", prixVente: 470, prixAchat: 330, marge: 140 },
    { sku: "197605231571", gc: "197605231571", ref: "SAMSUNG GALAXY S23 ULTRA VERT 512 GO", brand: "SAMSUNG", dateRetour: "12/06/2026 09:47", motif: "RETR/E", note: "le client prefere iphone", prixVente: 509.99, prixAchat: 280, marge: 229.99 },
    { sku: "197601249191", gc: "197601249191", ref: "APPLE IPHONE 14 PRO MAX VIOLET INTENSE 512 GO", brand: "APPLE", dateRetour: "12/06/2026 13:21", motif: "RETR/E", note: "code sur le telephone", prixVente: 539.99, prixAchat: 460, marge: 79.99 },
    { sku: "197606107539", gc: "197606107539", ref: "APPLE IPHONE 15 NOIR 128 GO", brand: "APPLE", dateRetour: "12/06/2026 19:19", motif: "ERRC/R", note: "", prixVente: 459.99, prixAchat: 350, marge: 109.99 },
    { sku: "197605181243", gc: "197605181243", ref: "APPLE IPHONE 15 NOIR 128 GO", brand: "APPLE", dateRetour: "13/06/2026 11:23", motif: "RETR/E", note: "CHANGEMENT D'AVIS", prixVente: 449.99, prixAchat: 340, marge: 109.99 },
    { sku: "197602071310", gc: "197602071310", ref: "SAMSUNG GALAXY A06 GOLD 64 GO", brand: "SAMSUNG", dateRetour: "19/06/2026 10:57", motif: "RETR/E", note: "", prixVente: 114.99, prixAchat: 89, marge: 25.99 },
    { sku: "197512150795", gc: "197512150795", ref: "SAMSUNG GALAXY Z FLIP4 NOIR 128 GO", brand: "SAMSUNG", dateRetour: "20/06/2026 11:28", motif: "RETR/E", note: "impossible de passer les appel , BL OK peut etre antenne reseau ?", prixVente: 157.49, prixAchat: 150, marge: 7.49 },
    { sku: "197601065289", gc: "197601065289", ref: "APPLE IPHONE 13 PRO MAX GRAPHITE 128 GO", brand: "APPLE", dateRetour: "20/06/2026 17:09", motif: "RETR/E", note: "antenne cellulaire hs", prixVente: 337.49, prixAchat: 420, marge: -82.51 },
    { sku: "197606127622", gc: "197606127622", ref: "SAMSUNG GALAXY S23 FE GRAPHITE 128 GO", brand: "SAMSUNG", dateRetour: "22/06/2026 16:07", motif: "RETR/R", note: "pas satisfait", prixVente: 269.99, prixAchat: 150, marge: 119.99 },
    { sku: "197606127622", gc: "197606127622", ref: "SAMSUNG GALAXY S23 FE GRAPHITE 128 GO", brand: "SAMSUNG", dateRetour: "22/06/2026 16:09", motif: "RETR/R", note: "", prixVente: 269.99, prixAchat: 150, marge: 119.99 },
    { sku: "197602071301", gc: "197602071301", ref: "SAMSUNG GALAXY A14 NOIR 128 GO", brand: "SAMSUNG", dateRetour: "23/06/2026 17:30", motif: "RETR/E", note: "", prixVente: 99.99, prixAchat: 70, marge: 29.99 },
    { sku: "197606047197", gc: "197606047197", ref: "APPLE IPHONE 14 BLEU 128 GO", brand: "APPLE", dateRetour: "23/06/2026 18:37", motif: "RETR/E", note: "", prixVente: 379.99, prixAchat: 270, marge: 109.99 },
    { sku: "197606157938", gc: "197606157938", ref: "APPLE IPHONE 13 PRO MAX BLEU ALPIN 128 GO", brand: "APPLE", dateRetour: "27/06/2026 14:14", motif: "DEFE/E", note: "dysfonctionnement bouton allumage + capteur de proximité à changer", prixVente: 415, prixAchat: 291, marge: 124 },
    { sku: "197512201882", gc: "197512201882", ref: "APPLE IPHONE 11 PRO VERT NUIT 64 GO", brand: "APPLE", dateRetour: "27/06/2026 18:45", motif: "ANNZ/E", note: "CLIENT NON SATISFAIT PAS L'ECOSYSTEME APPLE", prixVente: 142.49, prixAchat: 140, marge: 2.49 },
    { sku: "197606127714", gc: "197606127714", ref: "APPLE IPHONE 13 PRO BLEU ALPIN 128 GO", brand: "APPLE", dateRetour: "30/06/2026 10:25", motif: "DEFE/E", note: "surchauffe, téléphone fait des actions tout seul (batterie / écran changés)", prixVente: 394.99, prixAchat: 231.48, marge: 163.51 },
    { sku: "197605160900", gc: "197605160900", ref: "APPLE IPHONE 15 PRO TITANE NATUREL 128 GO", brand: "APPLE", dateRetour: "02/07/2026 17:28", motif: "RETR/E", note: "camera avant tache + flou", prixVente: 589.99, prixAchat: 480, marge: 109.99 },
    // 2 nouveaux retours du 08/07 (Liste_retour_du_05_Juillet_au_07_Juillet.pdf, famille TLCE uniquement,
    // montants vérifiés contre le Journal des ventes détaillé : -259,99€/-99,99€, identiques)
    { sku: "197601065320", gc: "197601065320", ref: "APPLE IPHONE 12 PRO GRAPHITE 128 GO", brand: "APPLE", dateRetour: "06/07/2026 14:24", motif: "DEFE/E", note: "batterie se decharge rapidement", prixVente: 259.99, prixAchat: 200.0, marge: 59.99 },
    { sku: "197602071301", gc: "197602071301", ref: "SAMSUNG GALAXY A14 NOIR 128 GO", brand: "SAMSUNG", dateRetour: "06/07/2026 18:32", motif: "DEFE/E", note: "probleme de tactile, il fonctionne aleatoirement. Vu par PL", prixVente: 99.99, prixAchat: 70.0, marge: 29.99 },
];
// ── RETOURS PAR MOIS (ajouté 03/07, à la demande du manager : "pour l'évolution du CA vente dans le
// dashboard compte aussi les retours pas que les ventes") — les 52 retours réels ci-dessus (RETOURS_DETAIL)
// sont agrégés par mois calendaire (via dateRetour) pour pouvoir les déduire du CA/marge "ventes brutes" de
// chaque mois, exactement comme le fait déjà le KPI global CA_NET/MARGE_NETTE en haut du Dashboard — sauf que
// là c'est réparti mois par mois au lieu d'être un seul total sur toute la période.
const MOIS_ABBR = { "01": "Jan", "02": "Fév", "03": "Mar", "04": "Avr", "05": "Mai", "06": "Jun", "07": "Juil", "12": "Déc" };
const RETOURS_PAR_MOIS = RETOURS_DETAIL.reduce((acc, r) => {
    const m = MOIS_ABBR[r.dateRetour.slice(3, 5)] || r.dateRetour.slice(3, 5);
    if (!acc[m])
        acc[m] = { ca: 0, marge: 0 };
    acc[m].ca += r.prixVente || 0;
    acc[m].marge += r.marge || 0;
    return acc;
}, {});
// ── GAMME RÉSEAU — RÉFÉRENCES MANQUANTES (ajouté 02/07, à la demande du manager) ──────────────
// Source réelle : "Gamme par référence" (rapport réseau Kyklos/EasyCash) — liste les références couvrant
// les premiers ~50% de part de volume cumulée sur le réseau (le nombre de lignes varie selon la concentration
// de la demande : 122 lignes le 02/07, 80 lignes le 06/07), classées par pourcentage de part de volume, avec
// pour chacune notre stock (VolumeStock/VendableStock/TotalStock) et le prix easyprice recommandé par le réseau.
// Mise à jour 06/07 (nouveau rapport, même titre PDF "Gamme par référence", généré le 06/07 à 08:35) : les 77
// références ci-dessous sont celles où les 3 colonnes de stock sont vides dans ce nouveau PDF source : on
// n'en a AUCUN exemplaire actuellement. Triées par pourcentage de demande décroissant (les plus demandées
// d'abord = les plus prioritaires à réapprovisionner). demandePct = part de volume de cette référence sur
// le réseau, volCumul = part cumulée jusqu'à cette ligne, price = prix easyprice recommandé.
const GAMME_REFERENCES_MANQUANTES = [
    { ref: "APPLE IPHONE 15 NOIR 128 GO", brand: "APPLE", price: 454.99, demandePct: 1.28, volCumul: 2.87 },
    { ref: "APPLE IPHONE 13 MINUIT 128 GO", brand: "APPLE", price: 279.99, demandePct: 1.17, volCumul: 5.27 },
    { ref: "APPLE IPHONE 12 BLEU 64 GO", brand: "APPLE", price: 204.99, demandePct: 0.89, volCumul: 9.28 },
    { ref: "APPLE IPHONE 15 BLEU 128 GO", brand: "APPLE", price: 459.99, demandePct: 0.75, volCumul: 13.32 },
    { ref: "APPLE IPHONE 11 BLANC 64 GO", brand: "APPLE", price: 159.99, demandePct: 0.65, volCumul: 16.07 },
    { ref: "APPLE IPHONE 14 PRO VIOLET INTENSE 128 GO", brand: "APPLE", price: 474.99, demandePct: 0.64, volCumul: 16.71 },
    { ref: "APPLE IPHONE 12 NOIR 128 GO", brand: "APPLE", price: 224.99, demandePct: 0.58, volCumul: 17.88 },
    { ref: "APPLE IPHONE 11 NOIR 128 GO", brand: "APPLE", price: 174.99, demandePct: 0.56, volCumul: 20.73 },
    { ref: "APPLE IPHONE 15 PRO MAX TITANE BLEU 256 GO", brand: "APPLE", price: 674.99, demandePct: 0.56, volCumul: 21.29 },
    { ref: "APPLE IPHONE 16 NOIR 128 GO", brand: "APPLE", price: 624.99, demandePct: 0.53, volCumul: 23.42 },
    { ref: "APPLE IPHONE 16 PRO MAX TITANE SABLE 256 GO", brand: "APPLE", price: 849.99, demandePct: 0.53, volCumul: 23.95 },
    { ref: "APPLE IPHONE 13 ROUGE 128 GO", brand: "APPLE", price: 279.99, demandePct: 0.44, volCumul: 26.85 },
    { ref: "APPLE IPHONE 11 ROUGE 64 GO", brand: "APPLE", price: 164.99, demandePct: 0.43, volCumul: 27.28 },
    { ref: "APPLE IPHONE 12 PRO MAX BLEU PACIFIQUE 128 GO", brand: "APPLE", price: 324.99, demandePct: 0.42, volCumul: 28.56 },
    { ref: "SAMSUNG GALAXY S23 NOIR 128 GO", brand: "SAMSUNG", price: 299.99, demandePct: 0.42, volCumul: 29.4 },
    { ref: "APPLE IPHONE 15 PRO TITANE NOIR 128 GO", brand: "APPLE", price: 584.99, demandePct: 0.41, volCumul: 29.81 },
    { ref: "APPLE IPHONE 12 BLANC 64 GO", brand: "APPLE", price: 204.99, demandePct: 0.39, volCumul: 30.99 },
    { ref: "SAMSUNG GALAXY A32 5G AWESOME BLACK 128 GO", brand: "SAMSUNG", price: 129.99, demandePct: 0.39, volCumul: 31.38 },
    { ref: "APPLE IPHONE 12 PRO GRAPHITE 128 GO", brand: "APPLE", price: 279.99, demandePct: 0.37, volCumul: 32.12 },
    { ref: "APPLE IPHONE 16 OUTREMER 128 GO", brand: "APPLE", price: 619.99, demandePct: 0.37, volCumul: 32.49 },
    { ref: "APPLE IPHONE 16 PRO MAX TITANE NOIR 256 GO", brand: "APPLE", price: 844.99, demandePct: 0.37, volCumul: 32.86 },
    { ref: "APPLE IPHONE 15 PLUS NOIR 128 GO", brand: "APPLE", price: 479.99, demandePct: 0.36, volCumul: 33.58 },
    { ref: "SAMSUNG GALAXY A20E NOIR 32 GO", brand: "SAMSUNG", price: 79.99, demandePct: 0.35, volCumul: 34.28 },
    { ref: "SAMSUNG GALAXY A32 AWESOME BLACK 128 GO", brand: "SAMSUNG", price: 114.99, demandePct: 0.35, volCumul: 34.98 },
    { ref: "SAMSUNG GALAXY A34 5G NOIR 128 GO", brand: "SAMSUNG", price: 179.99, demandePct: 0.32, volCumul: 35.3 },
    { ref: "APPLE IPHONE 12 MAUVE 64 GO", brand: "APPLE", price: 214.99, demandePct: 0.31, volCumul: 35.92 },
    { ref: "SAMSUNG GALAXY A33 5G NOIR 128 GO", brand: "SAMSUNG", price: 139.99, demandePct: 0.31, volCumul: 36.54 },
    { ref: "APPLE IPHONE 14 PLUS MINUIT 128 GO", brand: "APPLE", price: 389.99, demandePct: 0.3, volCumul: 37.15 },
    { ref: "SAMSUNG GALAXY A54 5G NOIR 128 GO", brand: "SAMSUNG", price: 199.99, demandePct: 0.3, volCumul: 37.45 },
    { ref: "SAMSUNG GALAXY A05S NOIR 64 GO", brand: "SAMSUNG", price: 104.99, demandePct: 0.3, volCumul: 37.75 },
    { ref: "APPLE IPHONE 16 PRO TITANE SABLE 128 GO", brand: "APPLE", price: 724.99, demandePct: 0.3, volCumul: 38.05 },
    { ref: "APPLE IPHONE 17 PRO MAX BLEU INTENSE 256 GO", brand: "APPLE", price: 1254.99, demandePct: 0.3, volCumul: 38.35 },
    { ref: "SAMSUNG GALAXY S21 5G PHANTOM GRAY 128 GO", brand: "SAMSUNG", price: 204.99, demandePct: 0.28, volCumul: 38.63 },
    { ref: "SAMSUNG GALAXY A16 GRIS 128 GO", brand: "SAMSUNG", price: 144.99, demandePct: 0.28, volCumul: 39.19 },
    { ref: "APPLE IPHONE 16 ROSE 128 GO", brand: "APPLE", price: 619.99, demandePct: 0.27, volCumul: 39.73 },
    { ref: "SAMSUNG GALAXY S21 FE 5G GRAPHITE 128 GO", brand: "SAMSUNG", price: 194.99, demandePct: 0.27, volCumul: 40.0 },
    { ref: "SAMSUNG GALAXY S23 ULTRA NOIR 256 GO", brand: "SAMSUNG", price: 464.99, demandePct: 0.26, volCumul: 40.52 },
    { ref: "SAMSUNG GALAXY A06 NOIR 64 GO", brand: "SAMSUNG", price: 109.99, demandePct: 0.26, volCumul: 40.78 },
    { ref: "SAMSUNG GALAXY A52S 5G NOIR 128 GO", brand: "SAMSUNG", price: 139.99, demandePct: 0.25, volCumul: 41.03 },
    { ref: "APPLE IPHONE SE (2022) MINUIT 64 GO", brand: "APPLE", price: 144.99, demandePct: 0.25, volCumul: 41.28 },
    { ref: "APPLE IPHONE 17 NOIR 256 GO", brand: "APPLE", price: 824.99, demandePct: 0.25, volCumul: 41.53 },
    { ref: "APPLE IPHONE 12 MINI NOIR 64 GO", brand: "APPLE", price: 189.99, demandePct: 0.24, volCumul: 41.77 },
    { ref: "APPLE IPHONE 13 PRO OR 128 GO", brand: "APPLE", price: 394.99, demandePct: 0.24, volCumul: 42.01 },
    { ref: "SAMSUNG GALAXY S24 NOIR 128 GO", brand: "SAMSUNG", price: 369.99, demandePct: 0.24, volCumul: 42.25 },
    { ref: "APPLE IPHONE 16 PRO TITANE NOIR 128 GO", brand: "APPLE", price: 719.99, demandePct: 0.24, volCumul: 42.49 },
    { ref: "APPLE IPHONE 17 PRO MAX ORANGE COSMIQUE 256 GO", brand: "APPLE", price: 1259.99, demandePct: 0.24, volCumul: 42.73 },
    { ref: "APPLE IPHONE 11 BLANC 128 GO", brand: "APPLE", price: 179.99, demandePct: 0.23, volCumul: 42.96 },
    { ref: "APPLE IPHONE 13 MINI MINUIT 128 GO", brand: "APPLE", price: 264.99, demandePct: 0.23, volCumul: 43.19 },
    { ref: "SAMSUNG GALAXY A23 5G NOIR 128 GO", brand: "SAMSUNG", price: 134.99, demandePct: 0.23, volCumul: 43.42 },
    { ref: "APPLE IPHONE 15 VERT 128 GO", brand: "APPLE", price: 459.99, demandePct: 0.23, volCumul: 43.65 },
    { ref: "APPLE IPHONE 17 PRO ORANGE COSMIQUE 256 GO", brand: "APPLE", price: 1144.99, demandePct: 0.23, volCumul: 43.88 },
    { ref: "APPLE IPHONE XR BLANC 64 GO", brand: "APPLE", price: 124.99, demandePct: 0.22, volCumul: 44.1 },
    { ref: "APPLE IPHONE 12 ROUGE 64 GO", brand: "APPLE", price: 204.99, demandePct: 0.22, volCumul: 44.32 },
    { ref: "APPLE IPHONE 12 PRO MAX GRAPHITE 128 GO", brand: "APPLE", price: 329.99, demandePct: 0.22, volCumul: 44.54 },
    { ref: "XIAOMI REDMI 15C NOIR 128 GO", brand: "XIAOMI", price: 124.99, demandePct: 0.22, volCumul: 44.76 },
    { ref: "APPLE IPHONE XR ROUGE 64 GO", brand: "APPLE", price: 124.99, demandePct: 0.21, volCumul: 44.97 },
    { ref: "APPLE IPHONE 14 PLUS BLEU 128 GO", brand: "APPLE", price: 374.99, demandePct: 0.21, volCumul: 45.39 },
    { ref: "APPLE IPHONE 16E NOIR 128 GO", brand: "APPLE", price: 454.99, demandePct: 0.21, volCumul: 45.6 },
    { ref: "APPLE IPHONE 12 MINI BLEU 64 GO", brand: "APPLE", price: 189.99, demandePct: 0.2, volCumul: 46.0 },
    { ref: "APPLE IPHONE 14 PRO MAX OR 128 GO", brand: "APPLE", price: 534.99, demandePct: 0.2, volCumul: 46.2 },
    { ref: "APPLE IPHONE 15 PLUS BLEU 128 GO", brand: "APPLE", price: 494.99, demandePct: 0.2, volCumul: 46.4 },
    { ref: "SAMSUNG GALAXY A15 BLEU 128 GO", brand: "SAMSUNG", price: 129.99, demandePct: 0.2, volCumul: 46.6 },
    { ref: "XIAOMI REDMI NOTE 13 NOIR 128 GO", brand: "XIAOMI", price: 129.99, demandePct: 0.2, volCumul: 46.8 },
    { ref: "SAMSUNG GALAXY A26 5G NOIR 128 GO", brand: "SAMSUNG", price: 204.99, demandePct: 0.2, volCumul: 47.0 },
    { ref: "XIAOMI REDMI A5 NOIR 64 GO", brand: "XIAOMI", price: 94.99, demandePct: 0.2, volCumul: 47.2 },
    { ref: "XIAOMI REDMI 15C NOIR 256 GO", brand: "XIAOMI", price: 134.99, demandePct: 0.2, volCumul: 47.4 },
    { ref: "APPLE IPHONE 17 PRO BLEU INTENSE 256 GO", brand: "APPLE", price: 1129.99, demandePct: 0.2, volCumul: 47.6 },
    { ref: "APPLE IPHONE 13 PRO ARGENT 128 GO", brand: "APPLE", price: 394.99, demandePct: 0.19, volCumul: 47.98 },
    { ref: "APPLE IPHONE 14 PLUS MAUVE 128 GO", brand: "APPLE", price: 394.99, demandePct: 0.19, volCumul: 48.17 },
    { ref: "TCL 501 NOIR 32 GO", brand: "TCL", price: 54.99, demandePct: 0.19, volCumul: 48.36 },
    { ref: "APPLE IPHONE 12 VERT 64 GO", brand: "APPLE", price: 209.99, demandePct: 0.18, volCumul: 48.54 },
    { ref: "APPLE IPHONE 12 PRO OR 128 GO", brand: "APPLE", price: 289.99, demandePct: 0.18, volCumul: 48.72 },
    { ref: "SAMSUNG GALAXY S20 FE CLOUD NAVY 128 GO", brand: "SAMSUNG", price: 159.99, demandePct: 0.18, volCumul: 48.9 },
    { ref: "APPLE IPHONE 14 PRO NOIR SIDÉRAL 256 GO", brand: "APPLE", price: 514.99, demandePct: 0.18, volCumul: 49.08 },
    { ref: "APPLE IPHONE 14 PRO ARGENT 128 GO", brand: "APPLE", price: 474.99, demandePct: 0.18, volCumul: 49.26 },
    { ref: "SAMSUNG GALAXY A14 5G NOIR 64 GO", brand: "SAMSUNG", price: 119.99, demandePct: 0.18, volCumul: 49.44 },
    { ref: "APPLE IPHONE 15 PLUS ROSE 128 GO", brand: "APPLE", price: 494.99, demandePct: 0.18, volCumul: 49.62 }
];
// Taux de couverture réels indiqués en bas du rapport source (calculés par Kyklos sur l'ensemble des
// références de la gamme réseau, pas seulement les lignes affichées ci-dessus) — mis à jour 06/07 avec le
// nouveau rapport : 28.33 pourcent des références de la gamme sont couvertes (au moins 1 exemplaire en
// stock, contre 33.61% le 02/07), 37.59 pourcent en couverture pondérée par la demande (contre 44.58% le
// 02/07) — la couverture a légèrement baissé, cohérent avec le stock qui est passé de 136 à 129 articles.
const GAMME_TAUX_COUVERTURE = 28.33;
const GAMME_TAUX_COUVERTURE_PONDERE = 37.59;
const GAMME_DATE_RAPPORT = "06/07/2026";
// ── COMPARATIF FOURNISSEURS Dipli / Foxway / Recommerce (mis à jour 09/07/2026, 3e fournisseur ajouté) ──
// Sources réelles : "Export_finder_products_20260709_160445.xlsx" (Dipli, 425 lignes téléphonie retenues sur
// 624 — tablettes et autres catégories exclues à la demande du manager, "prendre que la partie téléphone"),
// "allpricelistsThursday_July_9_2026.xlsx" (Foxway, feuilles "Mobile devices"/"Mobile devices VM", 4345 lignes
// téléphonie retenues, tablettes exclues) et "Stock_Unitaire_Premium_TVASM_et_HT_0707.xlsx" (Recommerce, 294
// lignes téléphonie sur les onglets ECO_TVASM/PREMIUM_TVASM/PREMIUM_HT/ECO_HT + OFFRES, 1 tablette iPad
// exclue). Rapprochement automatique par marque + modèle (texte), fiable sur le nom du modèle mais À VÉRIFIER
// au cas par cas avant commande (grade réel, état). Prix HT tels que fournis, en euros (devise non confirmée
// explicitement dans les fichiers mais cohérente avec des prix pratiqués en France/UE — hypothèse, à valider).
// Grades non convertis/fusionnés entre fournisseurs, chacun garde sa propre échelle : Dipli = Grade
// A/B/C/Mixte/Neuf ; Foxway = Grade A+/A/AB/B/BC/C+/C/Swap/Brand New (Appearance) + un état de fonctionnement
// séparé ; Recommerce = Grade A/B uniquement (A = gamme "Premium", B = gamme "Eco", cf. légende du fichier
// source). RÉGIME DE TVA affiché tel quel pour chaque offre : "Tva classique"/"Classique (non marge)" = TVA en
// principe récupérable en plus du prix HT si EasyCash y est assujetti ; "Tva sur marge"/"Marge (VM)" (régime de
// la marge, art. 297 A du CGI, biens d'occasion) = la TVA n'est calculée que sur la marge dégagée à la REVENTE,
// le prix HT affiché est donc a priori déjà le montant total payé à l'achat. Explication générale, pas un
// conseil fiscal personnalisé — à confirmer avec un comptable avant toute décision d'achat.
// FOURNISSEURS_MEILLEURES_AFFAIRES : parmi nos modèles à forte rotation (nb de ventes réelles dans notre
// historique), le meilleur prix fournisseur trouvé en grade quasi-neuf (Grade A/A+ Foxway, Grade A/Neuf Dipli,
// Grade A Recommerce) tous fournisseurs confondus, comparé à notre prix de vente moyen historique pour ce
// modèle. Marge estimée à titre indicatif.
const FOURNISSEURS_MEILLEURES_AFFAIRES = [
    { brand: "APPLE", modele: "IPHONE 17 PRO", nVentes: 4, prixVenteMoyen: 1222.99, prixFournisseur: 980.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Blue, Orange, Silver", stockDispo: 8, margeEstimee: 242.99 },
    { brand: "APPLE", modele: "IPHONE 17", nVentes: 2, prixVenteMoyen: 873.32, prixFournisseur: 675.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Blue, Green, Purple, White", stockDispo: 20, margeEstimee: 198.32 },
    { brand: "APPLE", modele: "IPHONE 15 PRO", nVentes: 11, prixVenteMoyen: 589.08, prixFournisseur: 460.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Blue, Grey, White", stockDispo: 555, margeEstimee: 129.08 },
    { brand: "APPLE", modele: "IPHONE 16 PRO MAX", nVentes: 7, prixVenteMoyen: 854.28, prixFournisseur: 749.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Grey, White, Yellow", stockDispo: 168, margeEstimee: 105.28 },
    { brand: "APPLE", modele: "IPHONE 16", nVentes: 9, prixVenteMoyen: 643.88, prixFournisseur: 549.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Blue, Pink", stockDispo: 234, margeEstimee: 94.88 },
    { brand: "APPLE", modele: "IPHONE AIR", nVentes: 1, prixVenteMoyen: 721.0, prixFournisseur: 627.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "Black", stockDispo: 2, margeEstimee: 94.0 },
    { brand: "XIAOMI", modele: "REDMI NOTE 14 PRO", nVentes: 1, prixVenteMoyen: 209.99, prixFournisseur: 125.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black", stockDispo: 2, margeEstimee: 84.99 },
    { brand: "APPLE", modele: "IPHONE 14", nVentes: 11, prixVenteMoyen: 361.99, prixFournisseur: 280.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Blue, Purple, Red, White, Yellow", stockDispo: 475, margeEstimee: 81.99 },
    { brand: "APPLE", modele: "IPHONE 16E", nVentes: 2, prixVenteMoyen: 482.49, prixFournisseur: 410.0, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", couleurs: "Black, White", stockDispo: 23, margeEstimee: 72.49 },
    { brand: "APPLE", modele: "IPHONE 15", nVentes: 10, prixVenteMoyen: 467.49, prixFournisseur: 399.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Blue, Green, Pink", stockDispo: 3958, margeEstimee: 68.49 },
    { brand: "SAMSUNG", modele: "GALAXY A52S", nVentes: 1, prixVenteMoyen: 139.99, prixFournisseur: 77.0, source: "DIPLI", gradeTva: "Grade A | Tva classique", couleurs: "Noir", stockDispo: 2, margeEstimee: 62.99 },
    { brand: "APPLE", modele: "IPHONE 12 MINI", nVentes: 3, prixVenteMoyen: 203.32, prixFournisseur: 141.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Blue, Green, Red, White", stockDispo: 6, margeEstimee: 62.32 },
    { brand: "APPLE", modele: "IPHONE 15 PLUS", nVentes: 5, prixVenteMoyen: 489.99, prixFournisseur: 429.0, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", couleurs: "Black", stockDispo: 1, margeEstimee: 60.99 },
    { brand: "APPLE", modele: "IPHONE 11 PRO", nVentes: 5, prixVenteMoyen: 179.99, prixFournisseur: 120.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Gold, Green", stockDispo: 2, margeEstimee: 59.99 },
    { brand: "APPLE", modele: "IPHONE 14 PLUS", nVentes: 5, prixVenteMoyen: 383.95, prixFournisseur: 324.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Purple, Red, White, Yellow", stockDispo: 61, margeEstimee: 59.95 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, prixVenteMoyen: 109.16, prixFournisseur: 57.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Red, White", stockDispo: 1159, margeEstimee: 52.16 },
    { brand: "APPLE", modele: "IPHONE 15 PRO MAX", nVentes: 8, prixVenteMoyen: 629.55, prixFournisseur: 578.0, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", couleurs: "Blue, Grey", stockDispo: 8, margeEstimee: 51.55 },
    { brand: "APPLE", modele: "IPHONE 12", nVentes: 15, prixVenteMoyen: 212.49, prixFournisseur: 163.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Green, Purple, Red, White", stockDispo: 42, margeEstimee: 49.49 },
    { brand: "XIAOMI", modele: "15", nVentes: 1, prixVenteMoyen: 469.99, prixFournisseur: 424.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Green", stockDispo: 3, margeEstimee: 45.99 },
    { brand: "APPLE", modele: "IPHONE 14 PRO", nVentes: 14, prixVenteMoyen: 475.05, prixFournisseur: 433.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Gold, Purple, Silver", stockDispo: 6, margeEstimee: 42.05 },
    { brand: "APPLE", modele: "IPHONE XS MAX", nVentes: 1, prixVenteMoyen: 167.49, prixFournisseur: 130.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Gold, Grey", stockDispo: 3, margeEstimee: 37.49 },
    { brand: "APPLE", modele: "IPHONE 16 PRO", nVentes: 5, prixVenteMoyen: 786.99, prixFournisseur: 750.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Beige, Grey, White", stockDispo: 19, margeEstimee: 36.99 },
    { brand: "APPLE", modele: "IPHONE 13 PRO", nVentes: 6, prixVenteMoyen: 397.85, prixFournisseur: 365.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Blue, Gold, Graphite, Green", stockDispo: 4, margeEstimee: 32.85 },
    { brand: "APPLE", modele: "IPHONE 14 PRO MAX", nVentes: 10, prixVenteMoyen: 546.39, prixFournisseur: 519.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black", stockDispo: 87, margeEstimee: 27.39 },
    { brand: "APPLE", modele: "IPHONE 13 MINI", nVentes: 1, prixVenteMoyen: 271.66, prixFournisseur: 248.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Pink, Red, White", stockDispo: 20, margeEstimee: 23.66 },
    { brand: "APPLE", modele: "IPHONE 13 PRO MAX", nVentes: 14, prixVenteMoyen: 421.82, prixFournisseur: 399.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black", stockDispo: 308, margeEstimee: 22.82 },
    { brand: "APPLE", modele: "IPHONE 11", nVentes: 19, prixVenteMoyen: 168.11, prixFournisseur: 146.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Green, Purple, Red", stockDispo: 128, margeEstimee: 22.11 },
    { brand: "APPLE", modele: "IPHONE 13", nVentes: 20, prixVenteMoyen: 284.92, prixFournisseur: 263.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Blue, Green, Pink, Red, White", stockDispo: 167, margeEstimee: 21.92 },
    { brand: "SAMSUNG", modele: "GALAXY S23 FE", nVentes: 3, prixVenteMoyen: 259.99, prixFournisseur: 239.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black", stockDispo: 206, margeEstimee: 20.99 },
    { brand: "XIAOMI", modele: "REDMI 13C", nVentes: 1, prixVenteMoyen: 99.99, prixFournisseur: 79.0, source: "DIPLI", gradeTva: "Grade A | Tva classique", couleurs: "Noir", stockDispo: 3, margeEstimee: 20.99 },
    { brand: "SAMSUNG", modele: "GALAXY A32", nVentes: 4, prixVenteMoyen: 124.68, prixFournisseur: 109.0, source: "DIPLI", gradeTva: "Grade A | Tva classique", couleurs: "Noir", stockDispo: 15, margeEstimee: 15.68 },
    { brand: "XIAOMI", modele: "15T", nVentes: 1, prixVenteMoyen: 339.99, prixFournisseur: 327.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "Black", stockDispo: 1, margeEstimee: 12.99 },
    { brand: "XIAOMI", modele: "REDMI A5", nVentes: 1, prixVenteMoyen: 99.99, prixFournisseur: 87.0, source: "DIPLI", gradeTva: "Neuf | Tva sur marge", couleurs: "Noir", stockDispo: 10, margeEstimee: 12.99 },
    { brand: "SAMSUNG", modele: "GALAXY A14", nVentes: 4, prixVenteMoyen: 109.99, prixFournisseur: 99.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black", stockDispo: 32, margeEstimee: 10.99 },
    { brand: "APPLE", modele: "IPHONE 8", nVentes: 1, prixVenteMoyen: 89.99, prixFournisseur: 85.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Gold, Grey, Silver", stockDispo: 8, margeEstimee: 4.99 },
    { brand: "XIAOMI", modele: "REDMI A3", nVentes: 1, prixVenteMoyen: 89.99, prixFournisseur: 86.0, source: "DIPLI", gradeTva: "Neuf | Tva classique", couleurs: "Noir", stockDispo: 20, margeEstimee: 3.99 },
    { brand: "GOOGLE", modele: "PIXEL 6", nVentes: 2, prixVenteMoyen: 162.49, prixFournisseur: 160.0, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", couleurs: "Black", stockDispo: 1, margeEstimee: 2.49 },
    { brand: "SAMSUNG", modele: "GALAXY S24", nVentes: 1, prixVenteMoyen: 330.0, prixFournisseur: 349.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Purple", stockDispo: 98, margeEstimee: -19.0 },
    { brand: "SAMSUNG", modele: "GALAXY Z FOLD6", nVentes: 1, prixVenteMoyen: 734.99, prixFournisseur: 756.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Grey", stockDispo: 349, margeEstimee: -21.01 },
    { brand: "XIAOMI", modele: "13T", nVentes: 2, prixVenteMoyen: 195.0, prixFournisseur: 225.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black", stockDispo: 77, margeEstimee: -30.0 },
    { brand: "SAMSUNG", modele: "GALAXY S23", nVentes: 4, prixVenteMoyen: 297.49, prixFournisseur: 359.0, source: "RECOMMERCE", gradeTva: "Grade A | Marge (VM)", couleurs: "Black, Green, Purple", stockDispo: 184, margeEstimee: -61.51 },
    { brand: "GOOGLE", modele: "PIXEL 7 PRO", nVentes: 1, prixVenteMoyen: 188.99, prixFournisseur: 262.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "White", stockDispo: 1, margeEstimee: -73.01 },
    { brand: "APPLE", modele: "IPHONE 17 PRO MAX", nVentes: 4, prixVenteMoyen: 1316.24, prixFournisseur: 1485.0, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", couleurs: "Blue, Orange, Silver", stockDispo: 8, margeEstimee: -168.76 },
];
const FOURNISSEURS_GAMME_MANQUANTE = [
    { ref: "APPLE IPHONE 15 NOIR 128 GO", brand: "APPLE", stockage: 128, couleur: "NOIR", demandePct: 1.28, prixVenteCible: 454.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 350.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black, Blue", prixRecommerce: 409.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Blue, Green, Pink" },
    { ref: "APPLE IPHONE 13 MINUIT 128 GO", brand: "APPLE", stockage: 128, couleur: "MINUIT", demandePct: 1.17, prixVenteCible: 279.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 185.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black, Green, White", prixRecommerce: 249.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Blue, Green, Pink, Red, White" },
    { ref: "APPLE IPHONE 12 BLEU 64 GO", brand: "APPLE", stockage: 64, couleur: "BLEU", demandePct: 0.89, prixVenteCible: 204.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 105.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black, Blue, White", prixRecommerce: 189.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Blue" },
    { ref: "APPLE IPHONE 15 BLEU 128 GO", brand: "APPLE", stockage: 128, couleur: "BLEU", demandePct: 0.75, prixVenteCible: 459.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 350.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black, Blue", prixRecommerce: 409.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Blue, Green, Pink" },
    { ref: "APPLE IPHONE 11 BLANC 64 GO", brand: "APPLE", stockage: 64, couleur: "BLANC", demandePct: 0.65, prixVenteCible: 159.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 95.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black, Red, White", prixRecommerce: 149.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black" },
    { ref: "APPLE IPHONE 14 PRO VIOLET INTENSE 128 GO", brand: "APPLE", stockage: 128, couleur: "VIOLET INTENSE", demandePct: 0.64, prixVenteCible: 474.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 338.0, gradeFoxway: "Grade C | Marge (VM)", couleursFoxway: "Purple", prixRecommerce: 429.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Purple" },
    { ref: "APPLE IPHONE 12 NOIR 128 GO", brand: "APPLE", stockage: 128, couleur: "NOIR", demandePct: 0.58, prixVenteCible: 224.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 108.0, gradeFoxway: "Grade C | Marge (VM)", couleursFoxway: "Black, Blue, Red", prixRecommerce: 229.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Blue" },
    { ref: "APPLE IPHONE 11 NOIR 128 GO", brand: "APPLE", stockage: 128, couleur: "NOIR", demandePct: 0.56, prixVenteCible: 174.99, prixDipli: 88.0, gradeDipli: "Grade C | Tva sur marge", couleursDipli: "Mixte", prixFoxway: 100.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black", prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "APPLE IPHONE 15 PRO MAX TITANE BLEU 256 GO", brand: "APPLE", stockage: 256, couleur: "TITANE BLEU", demandePct: 0.56, prixVenteCible: 674.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 540.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Grey", prixRecommerce: 619.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Blue, Grey" },
    { ref: "APPLE IPHONE 16 NOIR 128 GO", brand: "APPLE", stockage: 128, couleur: "NOIR", demandePct: 0.53, prixVenteCible: 624.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 498.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black, Blue", prixRecommerce: 519.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Blue" },
    { ref: "APPLE IPHONE 16 PRO MAX TITANE SABLE 256 GO", brand: "APPLE", stockage: 256, couleur: "TITANE SABLE", demandePct: 0.53, prixVenteCible: 849.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 770.0, gradeFoxway: "Grade A | Classique (non marge)", couleursFoxway: "Beige, Black, Grey", prixRecommerce: 719.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Yellow" },
    { ref: "APPLE IPHONE 13 ROUGE 128 GO", brand: "APPLE", stockage: 128, couleur: "ROUGE", demandePct: 0.44, prixVenteCible: 279.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 185.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black, Green, White", prixRecommerce: 249.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Blue, Green, Pink, Red, White" },
    { ref: "APPLE IPHONE 11 ROUGE 64 GO", brand: "APPLE", stockage: 64, couleur: "ROUGE", demandePct: 0.43, prixVenteCible: 164.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 95.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black, Red, White", prixRecommerce: 149.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black" },
    { ref: "APPLE IPHONE 12 PRO MAX BLEU PACIFIQUE 128 GO", brand: "APPLE", stockage: 128, couleur: "BLEU PACIFIQUE", demandePct: 0.42, prixVenteCible: 324.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 186.0, gradeFoxway: "Grade C | Marge (VM)", couleursFoxway: "Blue", prixRecommerce: 319.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Blue" },
    { ref: "SAMSUNG GALAXY S23 NOIR 128 GO", brand: "SAMSUNG", stockage: 128, couleur: "NOIR", demandePct: 0.42, prixVenteCible: 299.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: null, gradeFoxway: null, couleursFoxway: null, prixRecommerce: 289.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Purple, White" },
    { ref: "APPLE IPHONE 15 PRO TITANE NOIR 128 GO", brand: "APPLE", stockage: 128, couleur: "TITANE NOIR", demandePct: 0.41, prixVenteCible: 584.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 450.0, gradeFoxway: "Grade B | Classique (non marge)", couleursFoxway: "Black, Blue, Grey", prixRecommerce: 529.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Blue" },
    { ref: "APPLE IPHONE 12 BLANC 64 GO", brand: "APPLE", stockage: 64, couleur: "BLANC", demandePct: 0.39, prixVenteCible: 204.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 105.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black, Blue, White", prixRecommerce: 189.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Blue" },
    { ref: "SAMSUNG GALAXY A32 5G AWESOME BLACK 128 GO", brand: "SAMSUNG", stockage: 128, couleur: "AWESOME BLACK", demandePct: 0.39, prixVenteCible: 129.99, prixDipli: 88.0, gradeDipli: "Grade C | Tva sur marge", couleursDipli: "Blanc", prixFoxway: null, gradeFoxway: null, couleursFoxway: null, prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "APPLE IPHONE 12 PRO GRAPHITE 128 GO", brand: "APPLE", stockage: 128, couleur: "GRAPHITE", demandePct: 0.37, prixVenteCible: 279.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 159.0, gradeFoxway: "Grade C | Marge (VM)", couleursFoxway: "Graphite", prixRecommerce: 289.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Blue" },
    { ref: "APPLE IPHONE 16 OUTREMER 128 GO", brand: "APPLE", stockage: 128, couleur: "OUTREMER", demandePct: 0.37, prixVenteCible: 619.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 498.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black, Blue", prixRecommerce: 519.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Blue" },
    { ref: "APPLE IPHONE 16 PRO MAX TITANE NOIR 256 GO", brand: "APPLE", stockage: 256, couleur: "TITANE NOIR", demandePct: 0.37, prixVenteCible: 844.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 770.0, gradeFoxway: "Grade A | Classique (non marge)", couleursFoxway: "Beige, Black, Grey", prixRecommerce: 719.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Yellow" },
    { ref: "APPLE IPHONE 15 PLUS NOIR 128 GO", brand: "APPLE", stockage: 128, couleur: "NOIR", demandePct: 0.36, prixVenteCible: 479.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 355.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black", prixRecommerce: 479.0, gradeRecommerce: "Grade A | Classique (non marge)", couleursRecommerce: "Black, Blue, Pink" },
    { ref: "SAMSUNG GALAXY A20E NOIR 32 GO", brand: "SAMSUNG", stockage: 32, couleur: "NOIR", demandePct: 0.35, prixVenteCible: 79.99, prixDipli: 93.0, gradeDipli: "Grade B | Tva classique", couleursDipli: "Bleu", prixFoxway: null, gradeFoxway: null, couleursFoxway: null, prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "SAMSUNG GALAXY A32 AWESOME BLACK 128 GO", brand: "SAMSUNG", stockage: 128, couleur: "AWESOME BLACK", demandePct: 0.35, prixVenteCible: 114.99, prixDipli: 88.0, gradeDipli: "Grade C | Tva sur marge", couleursDipli: "Blanc", prixFoxway: null, gradeFoxway: null, couleursFoxway: null, prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "SAMSUNG GALAXY A34 5G NOIR 128 GO", brand: "SAMSUNG", stockage: 128, couleur: "NOIR", demandePct: 0.32, prixVenteCible: 179.99, prixDipli: 84.0, gradeDipli: "Grade C | Tva sur marge", couleursDipli: "Mixte", prixFoxway: null, gradeFoxway: null, couleursFoxway: null, prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "APPLE IPHONE 12 MAUVE 64 GO", brand: "APPLE", stockage: 64, couleur: "MAUVE", demandePct: 0.31, prixVenteCible: 214.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 105.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black, Blue, White", prixRecommerce: 189.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Blue" },
    { ref: "APPLE IPHONE 14 PLUS MINUIT 128 GO", brand: "APPLE", stockage: 128, couleur: "MINUIT", demandePct: 0.3, prixVenteCible: 389.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 278.0, gradeFoxway: "Grade C+ | Marge (VM)", couleursFoxway: "Black", prixRecommerce: 329.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black" },
    { ref: "SAMSUNG GALAXY A54 5G NOIR 128 GO", brand: "SAMSUNG", stockage: 128, couleur: "NOIR", demandePct: 0.3, prixVenteCible: 199.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: null, gradeFoxway: null, couleursFoxway: null, prixRecommerce: 189.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black" },
    { ref: "APPLE IPHONE 16 PRO TITANE SABLE 128 GO", brand: "APPLE", stockage: 128, couleur: "TITANE SABLE", demandePct: 0.3, prixVenteCible: 724.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 630.0, gradeFoxway: "Grade C+ | Classique (non marge)", couleursFoxway: "Black, White", prixRecommerce: 699.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Yellow" },
    { ref: "APPLE IPHONE 17 PRO MAX BLEU INTENSE 256 GO", brand: "APPLE", stockage: 256, couleur: "BLEU INTENSE", demandePct: 0.3, prixVenteCible: 1254.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 1070.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Silver", prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "SAMSUNG GALAXY S21 5G PHANTOM GRAY 128 GO", brand: "SAMSUNG", stockage: 128, couleur: "PHANTOM GRAY", demandePct: 0.28, prixVenteCible: 204.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: null, gradeFoxway: null, couleursFoxway: null, prixRecommerce: 162.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Grey" },
    { ref: "APPLE IPHONE 16 ROSE 128 GO", brand: "APPLE", stockage: 128, couleur: "ROSE", demandePct: 0.27, prixVenteCible: 619.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 498.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black, Blue", prixRecommerce: 519.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Blue" },
    { ref: "SAMSUNG GALAXY S21 FE 5G GRAPHITE 128 GO", brand: "SAMSUNG", stockage: 128, couleur: "GRAPHITE", demandePct: 0.27, prixVenteCible: 194.99, prixDipli: 100.82, gradeDipli: "Grade C | Tva classique", couleursDipli: "Mixte", prixFoxway: null, gradeFoxway: null, couleursFoxway: null, prixRecommerce: 157.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black" },
    { ref: "SAMSUNG GALAXY S23 ULTRA NOIR 256 GO", brand: "SAMSUNG", stockage: 256, couleur: "NOIR", demandePct: 0.26, prixVenteCible: 464.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: null, gradeFoxway: null, couleursFoxway: null, prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "SAMSUNG GALAXY A52S 5G NOIR 128 GO", brand: "SAMSUNG", stockage: 128, couleur: "NOIR", demandePct: 0.25, prixVenteCible: 139.99, prixDipli: 98.0, gradeDipli: "Grade C | Tva classique", couleursDipli: "Blanc, Noir, Vert", prixFoxway: null, gradeFoxway: null, couleursFoxway: null, prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "APPLE IPHONE SE (2022) MINUIT 64 GO", brand: "APPLE", stockage: 64, couleur: "MINUIT", demandePct: 0.25, prixVenteCible: 144.99, prixDipli: 70.0, gradeDipli: "Grade C | Tva classique", couleursDipli: "Blanc, Noir, Rouge", prixFoxway: 35.0, gradeFoxway: "Grade BC | Classique (non marge)", couleursFoxway: "Grey", prixRecommerce: 99.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black" },
    { ref: "APPLE IPHONE 17 NOIR 256 GO", brand: "APPLE", stockage: 256, couleur: "NOIR", demandePct: 0.25, prixVenteCible: 824.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 675.0, gradeFoxway: "Grade A | Classique (non marge)", couleursFoxway: "Black, Blue, Purple, White", prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "APPLE IPHONE 12 MINI NOIR 64 GO", brand: "APPLE", stockage: 64, couleur: "NOIR", demandePct: 0.24, prixVenteCible: 189.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 100.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black, Blue, Red", prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "APPLE IPHONE 13 PRO OR 128 GO", brand: "APPLE", stockage: 128, couleur: "OR", demandePct: 0.24, prixVenteCible: 394.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 250.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Gold", prixRecommerce: 339.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Blue" },
    { ref: "SAMSUNG GALAXY S24 NOIR 128 GO", brand: "SAMSUNG", stockage: 128, couleur: "NOIR", demandePct: 0.24, prixVenteCible: 369.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: null, gradeFoxway: null, couleursFoxway: null, prixRecommerce: 329.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Grey, Purple" },
    { ref: "APPLE IPHONE 16 PRO TITANE NOIR 128 GO", brand: "APPLE", stockage: 128, couleur: "TITANE NOIR", demandePct: 0.24, prixVenteCible: 719.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 630.0, gradeFoxway: "Grade C+ | Classique (non marge)", couleursFoxway: "Black, White", prixRecommerce: 699.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Yellow" },
    { ref: "APPLE IPHONE 17 PRO MAX ORANGE COSMIQUE 256 GO", brand: "APPLE", stockage: 256, couleur: "ORANGE COSMIQUE", demandePct: 0.24, prixVenteCible: 1259.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 1070.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Silver", prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "APPLE IPHONE 11 BLANC 128 GO", brand: "APPLE", stockage: 128, couleur: "BLANC", demandePct: 0.23, prixVenteCible: 179.99, prixDipli: 88.0, gradeDipli: "Grade C | Tva sur marge", couleursDipli: "Mixte", prixFoxway: 100.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black", prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "APPLE IPHONE 13 MINI MINUIT 128 GO", brand: "APPLE", stockage: 128, couleur: "MINUIT", demandePct: 0.23, prixVenteCible: 264.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 164.0, gradeFoxway: "Grade C | Marge (VM)", couleursFoxway: "Blue", prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "SAMSUNG GALAXY A23 5G NOIR 128 GO", brand: "SAMSUNG", stockage: 128, couleur: "NOIR", demandePct: 0.23, prixVenteCible: 134.99, prixDipli: 77.0, gradeDipli: "Grade C | Tva sur marge", couleursDipli: "Mixte", prixFoxway: null, gradeFoxway: null, couleursFoxway: null, prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "APPLE IPHONE 15 VERT 128 GO", brand: "APPLE", stockage: 128, couleur: "VERT", demandePct: 0.23, prixVenteCible: 459.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 350.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black, Blue", prixRecommerce: 409.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Blue, Green, Pink" },
    { ref: "APPLE IPHONE 17 PRO ORANGE COSMIQUE 256 GO", brand: "APPLE", stockage: 256, couleur: "ORANGE COSMIQUE", demandePct: 0.23, prixVenteCible: 1144.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 960.0, gradeFoxway: "Grade B | Classique (non marge)", couleursFoxway: "Blue", prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "APPLE IPHONE XR BLANC 64 GO", brand: "APPLE", stockage: 64, couleur: "BLANC", demandePct: 0.22, prixVenteCible: 124.99, prixDipli: 104.0, gradeDipli: "Grade C | Tva classique", couleursDipli: "Blanc, Noir", prixFoxway: 64.0, gradeFoxway: "Grade C+ | Marge (VM)", couleursFoxway: "Black", prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "APPLE IPHONE 12 ROUGE 64 GO", brand: "APPLE", stockage: 64, couleur: "ROUGE", demandePct: 0.22, prixVenteCible: 204.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 105.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black, Blue, White", prixRecommerce: 189.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Blue" },
    { ref: "APPLE IPHONE 12 PRO MAX GRAPHITE 128 GO", brand: "APPLE", stockage: 128, couleur: "GRAPHITE", demandePct: 0.22, prixVenteCible: 329.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 186.0, gradeFoxway: "Grade C | Marge (VM)", couleursFoxway: "Blue", prixRecommerce: 319.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Blue" },
    { ref: "XIAOMI REDMI 15C NOIR 128 GO", brand: "XIAOMI", stockage: 128, couleur: "NOIR", demandePct: 0.22, prixVenteCible: 124.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 70.0, gradeFoxway: "Grade AB | Classique (non marge)", couleursFoxway: "Black", prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "APPLE IPHONE XR ROUGE 64 GO", brand: "APPLE", stockage: 64, couleur: "ROUGE", demandePct: 0.21, prixVenteCible: 124.99, prixDipli: 104.0, gradeDipli: "Grade C | Tva classique", couleursDipli: "Blanc, Noir", prixFoxway: 64.0, gradeFoxway: "Grade C+ | Marge (VM)", couleursFoxway: "Black", prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "APPLE IPHONE 14 PLUS BLEU 128 GO", brand: "APPLE", stockage: 128, couleur: "BLEU", demandePct: 0.21, prixVenteCible: 374.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 278.0, gradeFoxway: "Grade C+ | Marge (VM)", couleursFoxway: "Black", prixRecommerce: 329.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black" },
    { ref: "APPLE IPHONE 16E NOIR 128 GO", brand: "APPLE", stockage: 128, couleur: "NOIR", demandePct: 0.21, prixVenteCible: 454.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 410.0, gradeFoxway: "Grade A+ | Classique (non marge)", couleursFoxway: "Black, White", prixRecommerce: 419.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black" },
    { ref: "APPLE IPHONE 12 MINI BLEU 64 GO", brand: "APPLE", stockage: 64, couleur: "BLEU", demandePct: 0.2, prixVenteCible: 189.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 100.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black, Blue, Red", prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "APPLE IPHONE 14 PRO MAX OR 128 GO", brand: "APPLE", stockage: 128, couleur: "OR", demandePct: 0.2, prixVenteCible: 534.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 350.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Purple", prixRecommerce: 499.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Purple" },
    { ref: "APPLE IPHONE 15 PLUS BLEU 128 GO", brand: "APPLE", stockage: 128, couleur: "BLEU", demandePct: 0.2, prixVenteCible: 494.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 355.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black", prixRecommerce: 479.0, gradeRecommerce: "Grade A | Classique (non marge)", couleursRecommerce: "Black, Blue, Pink" },
    { ref: "SAMSUNG GALAXY A15 BLEU 128 GO", brand: "SAMSUNG", stockage: 128, couleur: "BLEU", demandePct: 0.2, prixVenteCible: 129.99, prixDipli: 92.0, gradeDipli: "Grade C | Tva classique", couleursDipli: "Noir", prixFoxway: null, gradeFoxway: null, couleursFoxway: null, prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "XIAOMI REDMI NOTE 13 NOIR 128 GO", brand: "XIAOMI", stockage: 128, couleur: "NOIR", demandePct: 0.2, prixVenteCible: 129.99, prixDipli: 100.0, gradeDipli: "Grade C | Tva sur marge", couleursDipli: "Bleu", prixFoxway: 77.0, gradeFoxway: "Grade C | Marge (VM)", couleursFoxway: "Blue", prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "XIAOMI REDMI A5 NOIR 64 GO", brand: "XIAOMI", stockage: 64, couleur: "NOIR", demandePct: 0.2, prixVenteCible: 94.99, prixDipli: 87.0, gradeDipli: "Neuf | Tva sur marge", couleursDipli: "Noir", prixFoxway: null, gradeFoxway: null, couleursFoxway: null, prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "XIAOMI REDMI 15C NOIR 256 GO", brand: "XIAOMI", stockage: 256, couleur: "NOIR", demandePct: 0.2, prixVenteCible: 134.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: null, gradeFoxway: null, couleursFoxway: null, prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "APPLE IPHONE 17 PRO BLEU INTENSE 256 GO", brand: "APPLE", stockage: 256, couleur: "BLEU INTENSE", demandePct: 0.2, prixVenteCible: 1129.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 960.0, gradeFoxway: "Grade B | Classique (non marge)", couleursFoxway: "Blue", prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "APPLE IPHONE 13 PRO ARGENT 128 GO", brand: "APPLE", stockage: 128, couleur: "ARGENT", demandePct: 0.19, prixVenteCible: 394.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 250.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Gold", prixRecommerce: 339.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Blue" },
    { ref: "APPLE IPHONE 14 PLUS MAUVE 128 GO", brand: "APPLE", stockage: 128, couleur: "MAUVE", demandePct: 0.19, prixVenteCible: 394.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 278.0, gradeFoxway: "Grade C+ | Marge (VM)", couleursFoxway: "Black", prixRecommerce: 329.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black" },
    { ref: "APPLE IPHONE 12 VERT 64 GO", brand: "APPLE", stockage: 64, couleur: "VERT", demandePct: 0.18, prixVenteCible: 209.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 105.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black, Blue, White", prixRecommerce: 189.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Blue" },
    { ref: "APPLE IPHONE 12 PRO OR 128 GO", brand: "APPLE", stockage: 128, couleur: "OR", demandePct: 0.18, prixVenteCible: 289.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 159.0, gradeFoxway: "Grade C | Marge (VM)", couleursFoxway: "Graphite", prixRecommerce: 289.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Blue" },
    { ref: "APPLE IPHONE 14 PRO NOIR SIDÉRAL 256 GO", brand: "APPLE", stockage: 256, couleur: "NOIR SIDÉRAL", demandePct: 0.18, prixVenteCible: 514.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 280.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black", prixRecommerce: null, gradeRecommerce: null, couleursRecommerce: null },
    { ref: "APPLE IPHONE 14 PRO ARGENT 128 GO", brand: "APPLE", stockage: 128, couleur: "ARGENT", demandePct: 0.18, prixVenteCible: 474.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 338.0, gradeFoxway: "Grade C | Marge (VM)", couleursFoxway: "Purple", prixRecommerce: 429.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black, Purple" },
    { ref: "SAMSUNG GALAXY A14 5G NOIR 64 GO", brand: "SAMSUNG", stockage: 64, couleur: "NOIR", demandePct: 0.18, prixVenteCible: 119.99, prixDipli: 92.0, gradeDipli: "Grade C | Tva sur marge", couleursDipli: "Argent, Noir", prixFoxway: null, gradeFoxway: null, couleursFoxway: null, prixRecommerce: 81.0, gradeRecommerce: "Grade B | Classique (non marge)", couleursRecommerce: "Black" },
    { ref: "APPLE IPHONE 15 PLUS ROSE 128 GO", brand: "APPLE", stockage: 128, couleur: "ROSE", demandePct: 0.18, prixVenteCible: 494.99, prixDipli: null, gradeDipli: null, couleursDipli: null, prixFoxway: 355.0, gradeFoxway: "Grade C | Classique (non marge)", couleursFoxway: "Black", prixRecommerce: 479.0, gradeRecommerce: "Grade A | Classique (non marge)", couleursRecommerce: "Black, Blue, Pink" },
];
const FOURNISSEURS_COMPARATIF = [
    { brand: "APPLE", modele: "IPHONE 13", nVentes: 20, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 163.0, nOffres: 14, couleurs: "Black, Blue, Green, Pink, Red, White", stockages: "128, 256", stockDispo: 130 },
    { brand: "APPLE", modele: "IPHONE 13", nVentes: 20, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 202.0, nOffres: 2, couleurs: "Black, Green", stockages: "128, 256", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE 13", nVentes: 20, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 213.0, nOffres: 13, couleurs: "Black, Blue, Green, Pink, Red, White", stockages: "128", stockDispo: 112 },
    { brand: "APPLE", modele: "IPHONE 13", nVentes: 20, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 215.0, nOffres: 18, couleurs: "Black, Blue, Green, Pink, Red, White", stockages: "128, 256", stockDispo: 1847 },
    { brand: "APPLE", modele: "IPHONE 13", nVentes: 20, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 225.0, nOffres: 21, couleurs: "Black, Blue, Green, Pink, Red, White", stockages: "128, 256, 512", stockDispo: 192 },
    { brand: "APPLE", modele: "IPHONE 13", nVentes: 20, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 235.0, nOffres: 18, couleurs: "Black, Blue, Green, Pink, Red, White", stockages: "128, 256, 512", stockDispo: 2121 },
    { brand: "APPLE", modele: "IPHONE 13", nVentes: 20, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 263.0, nOffres: 14, couleurs: "Black, Blue, Green, Pink, Red, White", stockages: "128, 256", stockDispo: 167 },
    { brand: "APPLE", modele: "IPHONE 13", nVentes: 20, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 294.0, nOffres: 9, couleurs: "Black, Pink, Red, White", stockages: "128, 256", stockDispo: 22 },
    { brand: "APPLE", modele: "IPHONE 13", nVentes: 20, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 295.0, nOffres: 9, couleurs: "Black, Blue, Green, Pink, Red, White", stockages: "128, 256", stockDispo: 245 },
    { brand: "APPLE", modele: "IPHONE 13", nVentes: 20, source: "FOXWAY", gradeTva: "Swap | Classique (non marge)", prixHt: 306.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 13", nVentes: 20, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", prixHt: 321.0, nOffres: 6, couleurs: "Black, Pink, Red, White", stockages: "128, 256", stockDispo: 39 },
    { brand: "APPLE", modele: "IPHONE 13", nVentes: 20, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 249.0, nOffres: 8, couleurs: "Black, Blue, Green, Pink, Red, White", stockages: "128, 256", stockDispo: 2924 },
    { brand: "APPLE", modele: "IPHONE 13", nVentes: 20, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 279.0, nOffres: 7, couleurs: "Black, Blue, Green, Pink, Red, White", stockages: "128, 256", stockDispo: 2132 },
    { brand: "APPLE", modele: "IPHONE 13", nVentes: 20, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", prixHt: 279.0, nOffres: 4, couleurs: "Black, Blue, Pink, White", stockages: "128", stockDispo: 1556 },
    { brand: "APPLE", modele: "IPHONE 13", nVentes: 20, source: "RECOMMERCE", gradeTva: "Grade A | Marge (VM)", prixHt: 339.0, nOffres: 4, couleurs: "Black, Blue, Pink, White", stockages: "128", stockDispo: 390 },
    { brand: "APPLE", modele: "IPHONE 11", nVentes: 19, source: "DIPLI", gradeTva: "Grade C | Tva sur marge", prixHt: 88.0, nOffres: 1, couleurs: "Mixte", stockages: "128", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 11", nVentes: 19, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 95.0, nOffres: 7, couleurs: "Black, Red, White", stockages: "64, 128", stockDispo: 21 },
    { brand: "APPLE", modele: "IPHONE 11", nVentes: 19, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 100.0, nOffres: 4, couleurs: "Black", stockages: "64, 128", stockDispo: 8 },
    { brand: "APPLE", modele: "IPHONE 11", nVentes: 19, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 104.0, nOffres: 10, couleurs: "Black, Purple, Red, White, Yellow", stockages: "64, 128", stockDispo: 13 },
    { brand: "APPLE", modele: "IPHONE 11", nVentes: 19, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 105.0, nOffres: 5, couleurs: "Black", stockages: "64, 128", stockDispo: 38 },
    { brand: "APPLE", modele: "IPHONE 11", nVentes: 19, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 109.0, nOffres: 5, couleurs: "Black, Purple", stockages: "64, 128", stockDispo: 7 },
    { brand: "APPLE", modele: "IPHONE 11", nVentes: 19, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 115.0, nOffres: 7, couleurs: "Black, Red, White", stockages: "64, 128", stockDispo: 12 },
    { brand: "APPLE", modele: "IPHONE 11", nVentes: 19, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 146.0, nOffres: 7, couleurs: "Black, Green, Purple, Red", stockages: "64, 128", stockDispo: 128 },
    { brand: "APPLE", modele: "IPHONE 11", nVentes: 19, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 175.0, nOffres: 1, couleurs: "Purple", stockages: "64", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 11", nVentes: 19, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 191.0, nOffres: 6, couleurs: "Black, Red, White", stockages: "64, 128", stockDispo: 24 },
    { brand: "APPLE", modele: "IPHONE 11", nVentes: 19, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 149.0, nOffres: 1, couleurs: "Black", stockages: "64", stockDispo: 159 },
    { brand: "APPLE", modele: "IPHONE 11", nVentes: 19, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", prixHt: 169.0, nOffres: 2, couleurs: "Black, White", stockages: "64", stockDispo: 111 },
    { brand: "APPLE", modele: "IPHONE 11", nVentes: 19, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 171.36, nOffres: 1, couleurs: "Black", stockages: "64", stockDispo: 63 },
    { brand: "APPLE", modele: "IPHONE 12", nVentes: 15, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 105.0, nOffres: 11, couleurs: "Black, Blue, Green, White", stockages: "64, 128, 256", stockDispo: 21 },
    { brand: "APPLE", modele: "IPHONE 12", nVentes: 15, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 108.0, nOffres: 6, couleurs: "Black, Blue, Red, White", stockages: "64, 128", stockDispo: 7 },
    { brand: "APPLE", modele: "IPHONE 12", nVentes: 15, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 120.0, nOffres: 12, couleurs: "Black, Blue, Green, Purple, Red, White", stockages: "64, 128, 256", stockDispo: 43 },
    { brand: "APPLE", modele: "IPHONE 12", nVentes: 15, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 156.0, nOffres: 20, couleurs: "Black, Blue, Green, Purple, Red, White", stockages: "64, 128, 256", stockDispo: 241 },
    { brand: "APPLE", modele: "IPHONE 12", nVentes: 15, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 159.0, nOffres: 12, couleurs: "Black, Blue, Green, Purple, Red, White", stockages: "64, 128, 256", stockDispo: 133 },
    { brand: "APPLE", modele: "IPHONE 12", nVentes: 15, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 163.0, nOffres: 8, couleurs: "Black, Green, Purple, Red, White", stockages: "64, 128", stockDispo: 42 },
    { brand: "APPLE", modele: "IPHONE 12", nVentes: 15, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 164.0, nOffres: 9, couleurs: "Black, Blue, Green, Red, White", stockages: "64", stockDispo: 24 },
    { brand: "APPLE", modele: "IPHONE 12", nVentes: 15, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 197.0, nOffres: 5, couleurs: "Black, Green, Purple", stockages: "64, 128", stockDispo: 8 },
    { brand: "APPLE", modele: "IPHONE 12", nVentes: 15, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 197.0, nOffres: 2, couleurs: "Green, White", stockages: "64", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 12", nVentes: 15, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 189.0, nOffres: 4, couleurs: "Black, Blue", stockages: "64, 128", stockDispo: 232 },
    { brand: "APPLE", modele: "IPHONE 12", nVentes: 15, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", prixHt: 209.0, nOffres: 6, couleurs: "Black, Blue, Purple, Red, White", stockages: "64, 128", stockDispo: 489 },
    { brand: "APPLE", modele: "IPHONE 12", nVentes: 15, source: "RECOMMERCE", gradeTva: "Grade A | Marge (VM)", prixHt: 219.0, nOffres: 4, couleurs: "Black, Blue, White", stockages: "64, 128", stockDispo: 216 },
    { brand: "APPLE", modele: "IPHONE 13 PRO MAX", nVentes: 14, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 300.0, nOffres: 5, couleurs: "Blue, Graphite, Green", stockages: "128, 1024", stockDispo: 5 },
    { brand: "APPLE", modele: "IPHONE 13 PRO MAX", nVentes: 14, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 345.0, nOffres: 2, couleurs: "Graphite, Silver", stockages: "128", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE 13 PRO MAX", nVentes: 14, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 355.0, nOffres: 1, couleurs: "Graphite", stockages: "256", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 13 PRO MAX", nVentes: 14, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 377.0, nOffres: 3, couleurs: "Blue, Gold, Graphite", stockages: "128, 256", stockDispo: 9 },
    { brand: "APPLE", modele: "IPHONE 13 PRO MAX", nVentes: 14, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 520.0, nOffres: 1, couleurs: "Silver", stockages: "1024", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 13 PRO MAX", nVentes: 14, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 379.0, nOffres: 3, couleurs: "Black, Blue", stockages: "128, 256", stockDispo: 409 },
    { brand: "APPLE", modele: "IPHONE 13 PRO MAX", nVentes: 14, source: "RECOMMERCE", gradeTva: "A+ | Classique (non marge)", prixHt: 379.0, nOffres: 1, couleurs: "Black", stockages: "", stockDispo: 150 },
    { brand: "APPLE", modele: "IPHONE 13 PRO MAX", nVentes: 14, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", prixHt: 399.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 308 },
    { brand: "APPLE", modele: "IPHONE 13 PRO MAX", nVentes: 14, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 429.0, nOffres: 2, couleurs: "Black, Blue", stockages: "128", stockDispo: 196 },
    { brand: "APPLE", modele: "IPHONE 14 PRO", nVentes: 14, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 280.0, nOffres: 1, couleurs: "Black", stockages: "256", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 14 PRO", nVentes: 14, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 338.0, nOffres: 1, couleurs: "Purple", stockages: "128", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 14 PRO", nVentes: 14, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 370.0, nOffres: 3, couleurs: "Black, Silver", stockages: "128, 256", stockDispo: 4 },
    { brand: "APPLE", modele: "IPHONE 14 PRO", nVentes: 14, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 433.0, nOffres: 4, couleurs: "Gold, Purple, Silver", stockages: "128, 1024", stockDispo: 6 },
    { brand: "APPLE", modele: "IPHONE 14 PRO", nVentes: 14, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 473.0, nOffres: 3, couleurs: "Black, Gold, Silver", stockages: "128", stockDispo: 12 },
    { brand: "APPLE", modele: "IPHONE 14 PRO", nVentes: 14, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 483.0, nOffres: 1, couleurs: "Gold", stockages: "128", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 14 PRO", nVentes: 14, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", prixHt: 578.0, nOffres: 1, couleurs: "Gold", stockages: "128", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 14 PRO", nVentes: 14, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 369.0, nOffres: 5, couleurs: "Black, Purple, Yellow", stockages: "128", stockDispo: 705 },
    { brand: "APPLE", modele: "IPHONE 14 PRO", nVentes: 14, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 439.0, nOffres: 3, couleurs: "Black, Purple", stockages: "128", stockDispo: 534 },
    { brand: "APPLE", modele: "IPHONE 14 PRO", nVentes: 14, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", prixHt: 449.0, nOffres: 1, couleurs: "Purple", stockages: "128", stockDispo: 84 },
    { brand: "APPLE", modele: "IPHONE 14 PRO", nVentes: 14, source: "RECOMMERCE", gradeTva: "Grade A | Marge (VM)", prixHt: 499.0, nOffres: 1, couleurs: "Purple", stockages: "128", stockDispo: 43 },
    { brand: "APPLE", modele: "IPHONE 14", nVentes: 11, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 229.0, nOffres: 6, couleurs: "Black, Blue, White", stockages: "128", stockDispo: 9 },
    { brand: "APPLE", modele: "IPHONE 14", nVentes: 11, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 230.0, nOffres: 16, couleurs: "Black, Blue, Purple, Red, White, Yellow", stockages: "128, 256, 512", stockDispo: 1523 },
    { brand: "APPLE", modele: "IPHONE 14", nVentes: 11, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 230.0, nOffres: 5, couleurs: "Black, Blue, White", stockages: "128, 256", stockDispo: 13 },
    { brand: "APPLE", modele: "IPHONE 14", nVentes: 11, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 240.0, nOffres: 6, couleurs: "Black, Blue, Red, White", stockages: "128, 256", stockDispo: 578 },
    { brand: "APPLE", modele: "IPHONE 14", nVentes: 11, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 262.0, nOffres: 10, couleurs: "Black, Blue, Purple, Red, White", stockages: "128, 256", stockDispo: 27 },
    { brand: "APPLE", modele: "IPHONE 14", nVentes: 11, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 280.0, nOffres: 15, couleurs: "Black, Blue, Purple, Red, White, Yellow", stockages: "128, 256, 512", stockDispo: 475 },
    { brand: "APPLE", modele: "IPHONE 14", nVentes: 11, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 295.0, nOffres: 11, couleurs: "Black, Blue, Purple, Red, White, Yellow", stockages: "128, 256", stockDispo: 563 },
    { brand: "APPLE", modele: "IPHONE 14", nVentes: 11, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 298.0, nOffres: 7, couleurs: "Blue, Purple, Red, White, Yellow", stockages: "128", stockDispo: 123 },
    { brand: "APPLE", modele: "IPHONE 14", nVentes: 11, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 341.0, nOffres: 14, couleurs: "Black, Blue, Purple, Red, White, Yellow", stockages: "128, 256, 512", stockDispo: 204 },
    { brand: "APPLE", modele: "IPHONE 14", nVentes: 11, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", prixHt: 347.0, nOffres: 7, couleurs: "Blue, Purple, Red, White, Yellow", stockages: "128, 512", stockDispo: 22 },
    { brand: "APPLE", modele: "IPHONE 14", nVentes: 11, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 299.0, nOffres: 4, couleurs: "Black, Blue, Purple, White", stockages: "128", stockDispo: 1500 },
    { brand: "APPLE", modele: "IPHONE 14", nVentes: 11, source: "RECOMMERCE", gradeTva: "A+ | Classique (non marge)", prixHt: 299.0, nOffres: 1, couleurs: "Black", stockages: "", stockDispo: 300 },
    { brand: "APPLE", modele: "IPHONE 14", nVentes: 11, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 329.0, nOffres: 4, couleurs: "Black, Blue, Purple, White", stockages: "128", stockDispo: 970 },
    { brand: "APPLE", modele: "IPHONE 14", nVentes: 11, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", prixHt: 339.0, nOffres: 3, couleurs: "Black, Purple, White", stockages: "128", stockDispo: 806 },
    { brand: "APPLE", modele: "IPHONE 14", nVentes: 11, source: "RECOMMERCE", gradeTva: "Grade A | Marge (VM)", prixHt: 379.0, nOffres: 2, couleurs: "Black, Purple", stockages: "128", stockDispo: 381 },
    { brand: "APPLE", modele: "IPHONE 15 PRO", nVentes: 11, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 435.0, nOffres: 16, couleurs: "Black, Blue, Grey, White", stockages: "128, 256", stockDispo: 755 },
    { brand: "APPLE", modele: "IPHONE 15 PRO", nVentes: 11, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 435.0, nOffres: 1, couleurs: "Black", stockages: "256", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 15 PRO", nVentes: 11, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 450.0, nOffres: 17, couleurs: "Black, Blue, Grey, White", stockages: "128, 256, 512", stockDispo: 1453 },
    { brand: "APPLE", modele: "IPHONE 15 PRO", nVentes: 11, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 460.0, nOffres: 24, couleurs: "Black, Blue, Grey, White", stockages: "128, 256, 512, 1024", stockDispo: 555 },
    { brand: "APPLE", modele: "IPHONE 15 PRO", nVentes: 11, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 500.0, nOffres: 15, couleurs: "Black, Blue, Grey, White", stockages: "128, 256", stockDispo: 90 },
    { brand: "APPLE", modele: "IPHONE 15 PRO", nVentes: 11, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 545.0, nOffres: 7, couleurs: "Black, Blue, Grey, White", stockages: "128, 256", stockDispo: 24 },
    { brand: "APPLE", modele: "IPHONE 15 PRO", nVentes: 11, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", prixHt: 580.0, nOffres: 2, couleurs: "Grey", stockages: "128, 256", stockDispo: 5 },
    { brand: "APPLE", modele: "IPHONE 15 PRO", nVentes: 11, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 583.0, nOffres: 7, couleurs: "Black, Blue, Grey", stockages: "128, 256", stockDispo: 24 },
    { brand: "APPLE", modele: "IPHONE 15 PRO", nVentes: 11, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 529.0, nOffres: 1, couleurs: "Blue", stockages: "128", stockDispo: 294 },
    { brand: "APPLE", modele: "IPHONE 15 PRO", nVentes: 11, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 539.0, nOffres: 1, couleurs: "Blue", stockages: "128", stockDispo: 259 },
    { brand: "APPLE", modele: "IPHONE 14 PRO MAX", nVentes: 10, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 350.0, nOffres: 1, couleurs: "Purple", stockages: "128", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 14 PRO MAX", nVentes: 10, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 377.0, nOffres: 2, couleurs: "Gold, Purple", stockages: "128", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE 14 PRO MAX", nVentes: 10, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 395.0, nOffres: 3, couleurs: "Black, Purple", stockages: "128", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 14 PRO MAX", nVentes: 10, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 420.0, nOffres: 1, couleurs: "Purple", stockages: "128", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 14 PRO MAX", nVentes: 10, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 535.0, nOffres: 1, couleurs: "Black", stockages: "1024", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 14 PRO MAX", nVentes: 10, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 499.0, nOffres: 2, couleurs: "Black, Purple", stockages: "128", stockDispo: 340 },
    { brand: "APPLE", modele: "IPHONE 14 PRO MAX", nVentes: 10, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", prixHt: 519.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 87 },
    { brand: "APPLE", modele: "IPHONE 14 PRO MAX", nVentes: 10, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 529.0, nOffres: 2, couleurs: "Black, Purple", stockages: "128", stockDispo: 108 },
    { brand: "APPLE", modele: "IPHONE 15", nVentes: 10, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 350.0, nOffres: 5, couleurs: "Black, Blue", stockages: "128, 256", stockDispo: 110 },
    { brand: "APPLE", modele: "IPHONE 15", nVentes: 10, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 366.0, nOffres: 12, couleurs: "Black, Blue, Green, Pink", stockages: "128, 256", stockDispo: 417 },
    { brand: "APPLE", modele: "IPHONE 15", nVentes: 10, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 366.0, nOffres: 4, couleurs: "Black, Blue", stockages: "128", stockDispo: 26 },
    { brand: "APPLE", modele: "IPHONE 15", nVentes: 10, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 390.0, nOffres: 13, couleurs: "Black, Blue, Green, Pink, Yellow", stockages: "128, 256", stockDispo: 420 },
    { brand: "APPLE", modele: "IPHONE 15", nVentes: 10, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 405.0, nOffres: 10, couleurs: "Black, Blue, Green, Yellow", stockages: "128, 256", stockDispo: 66 },
    { brand: "APPLE", modele: "IPHONE 15", nVentes: 10, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 415.0, nOffres: 7, couleurs: "Black, Blue, Green, Pink, Yellow", stockages: "128, 256", stockDispo: 207 },
    { brand: "APPLE", modele: "IPHONE 15", nVentes: 10, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 426.0, nOffres: 5, couleurs: "Black, Blue, Pink, Yellow", stockages: "128", stockDispo: 68 },
    { brand: "APPLE", modele: "IPHONE 15", nVentes: 10, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 440.0, nOffres: 9, couleurs: "Black, Blue, Green", stockages: "128, 256", stockDispo: 48 },
    { brand: "APPLE", modele: "IPHONE 15", nVentes: 10, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 464.0, nOffres: 4, couleurs: "Black, Blue, Green, Yellow", stockages: "128", stockDispo: 12 },
    { brand: "APPLE", modele: "IPHONE 15", nVentes: 10, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", prixHt: 480.0, nOffres: 2, couleurs: "Blue, Green", stockages: "128", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 15", nVentes: 10, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", prixHt: 399.0, nOffres: 6, couleurs: "Black, Blue, Green, Pink", stockages: "128", stockDispo: 3958 },
    { brand: "APPLE", modele: "IPHONE 15", nVentes: 10, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 409.0, nOffres: 5, couleurs: "Black, Blue, Green, Pink", stockages: "128, 256", stockDispo: 1887 },
    { brand: "APPLE", modele: "IPHONE 15", nVentes: 10, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 429.0, nOffres: 5, couleurs: "Black, Blue, Green, Pink", stockages: "128, 256", stockDispo: 1417 },
    { brand: "APPLE", modele: "IPHONE 15", nVentes: 10, source: "RECOMMERCE", gradeTva: "Grade A | Marge (VM)", prixHt: 449.0, nOffres: 5, couleurs: "Black, Blue, Green, Pink", stockages: "128", stockDispo: 1716 },
    { brand: "APPLE", modele: "IPHONE 16", nVentes: 9, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 498.0, nOffres: 5, couleurs: "Black, Blue, Pink", stockages: "128, 256", stockDispo: 20 },
    { brand: "APPLE", modele: "IPHONE 16", nVentes: 9, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 523.0, nOffres: 12, couleurs: "Black, Blue, Green, White", stockages: "128, 256", stockDispo: 163 },
    { brand: "APPLE", modele: "IPHONE 16", nVentes: 9, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 540.0, nOffres: 10, couleurs: "Black, Blue, Green, White", stockages: "128, 256", stockDispo: 50 },
    { brand: "APPLE", modele: "IPHONE 16", nVentes: 9, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 550.0, nOffres: 12, couleurs: "Black, Blue, Green, Pink, White", stockages: "128", stockDispo: 183 },
    { brand: "APPLE", modele: "IPHONE 16", nVentes: 9, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 555.0, nOffres: 14, couleurs: "Black, Blue, Green, Pink, White", stockages: "128, 256", stockDispo: 384 },
    { brand: "APPLE", modele: "IPHONE 16", nVentes: 9, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 556.0, nOffres: 5, couleurs: "Black, Blue, White", stockages: "128, 256", stockDispo: 11 },
    { brand: "APPLE", modele: "IPHONE 16", nVentes: 9, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 578.0, nOffres: 3, couleurs: "Black, Blue, White", stockages: "128", stockDispo: 13 },
    { brand: "APPLE", modele: "IPHONE 16", nVentes: 9, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 605.0, nOffres: 10, couleurs: "Black, Blue, Green, Pink, White", stockages: "128, 256", stockDispo: 23 },
    { brand: "APPLE", modele: "IPHONE 16", nVentes: 9, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 622.0, nOffres: 4, couleurs: "Black, Blue, Pink, White", stockages: "128, 256", stockDispo: 4 },
    { brand: "APPLE", modele: "IPHONE 16", nVentes: 9, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", prixHt: 633.0, nOffres: 6, couleurs: "Black, Blue, White", stockages: "128, 256", stockDispo: 6 },
    { brand: "APPLE", modele: "IPHONE 16", nVentes: 9, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 519.0, nOffres: 2, couleurs: "Black, Blue", stockages: "128", stockDispo: 275 },
    { brand: "APPLE", modele: "IPHONE 16", nVentes: 9, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", prixHt: 549.0, nOffres: 3, couleurs: "Black, Blue, Pink", stockages: "128", stockDispo: 234 },
    { brand: "APPLE", modele: "IPHONE 16", nVentes: 9, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 589.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 35 },
    { brand: "APPLE", modele: "IPHONE 16", nVentes: 9, source: "RECOMMERCE", gradeTva: "Grade A | Marge (VM)", prixHt: 619.0, nOffres: 2, couleurs: "Blue, Pink", stockages: "128", stockDispo: 107 },
    { brand: "APPLE", modele: "IPHONE 15 PRO MAX", nVentes: 8, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 540.0, nOffres: 1, couleurs: "Grey", stockages: "256", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE 15 PRO MAX", nVentes: 8, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 570.0, nOffres: 5, couleurs: "Black, Blue, Grey, White", stockages: "256", stockDispo: 16 },
    { brand: "APPLE", modele: "IPHONE 15 PRO MAX", nVentes: 8, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 578.0, nOffres: 3, couleurs: "Blue, Grey", stockages: "256", stockDispo: 8 },
    { brand: "APPLE", modele: "IPHONE 15 PRO MAX", nVentes: 8, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 580.0, nOffres: 3, couleurs: "Black, Blue, Grey", stockages: "256, 1024", stockDispo: 4 },
    { brand: "APPLE", modele: "IPHONE 15 PRO MAX", nVentes: 8, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 589.0, nOffres: 5, couleurs: "Black, Blue, Grey, White", stockages: "256", stockDispo: 5 },
    { brand: "APPLE", modele: "IPHONE 15 PRO MAX", nVentes: 8, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 589.0, nOffres: 5, couleurs: "Black, Blue, Grey", stockages: "256", stockDispo: 7 },
    { brand: "APPLE", modele: "IPHONE 15 PRO MAX", nVentes: 8, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 622.0, nOffres: 4, couleurs: "Black, Blue, Grey, White", stockages: "256", stockDispo: 29 },
    { brand: "APPLE", modele: "IPHONE 15 PRO MAX", nVentes: 8, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 630.0, nOffres: 5, couleurs: "Black, Grey, White", stockages: "256, 1024", stockDispo: 19 },
    { brand: "APPLE", modele: "IPHONE 15 PRO MAX", nVentes: 8, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 549.0, nOffres: 4, couleurs: "Black, Blue, Grey, Mix", stockages: "256", stockDispo: 389 },
    { brand: "APPLE", modele: "IPHONE 12 PRO", nVentes: 8, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 159.0, nOffres: 3, couleurs: "Gold, Graphite, Silver", stockages: "128, 256", stockDispo: 4 },
    { brand: "APPLE", modele: "IPHONE 12 PRO", nVentes: 8, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 160.0, nOffres: 2, couleurs: "Blue, Graphite", stockages: "256, 512", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE 12 PRO", nVentes: 8, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 175.0, nOffres: 2, couleurs: "Blue, Silver", stockages: "128", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE 12 PRO", nVentes: 8, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 180.0, nOffres: 3, couleurs: "Blue, Graphite", stockages: "128, 256", stockDispo: 4 },
    { brand: "APPLE", modele: "IPHONE 12 PRO", nVentes: 8, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 289.0, nOffres: 2, couleurs: "Black, Blue", stockages: "128", stockDispo: 81 },
    { brand: "APPLE", modele: "IPHONE 16 PRO MAX", nVentes: 7, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 695.0, nOffres: 1, couleurs: "Beige", stockages: "512", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE 16 PRO MAX", nVentes: 7, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 770.0, nOffres: 9, couleurs: "Beige, Black, Grey, White", stockages: "256, 512", stockDispo: 32 },
    { brand: "APPLE", modele: "IPHONE 16 PRO MAX", nVentes: 7, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 790.0, nOffres: 4, couleurs: "Beige, Black, White", stockages: "256, 512", stockDispo: 11 },
    { brand: "APPLE", modele: "IPHONE 16 PRO MAX", nVentes: 7, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 818.0, nOffres: 4, couleurs: "Beige, Black, White", stockages: "256", stockDispo: 6 },
    { brand: "APPLE", modele: "IPHONE 16 PRO MAX", nVentes: 7, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 840.0, nOffres: 5, couleurs: "Beige, Black, Grey", stockages: "256, 512", stockDispo: 19 },
    { brand: "APPLE", modele: "IPHONE 16 PRO MAX", nVentes: 7, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 840.0, nOffres: 3, couleurs: "Beige, Grey", stockages: "256", stockDispo: 4 },
    { brand: "APPLE", modele: "IPHONE 16 PRO MAX", nVentes: 7, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", prixHt: 916.0, nOffres: 2, couleurs: "Beige", stockages: "256, 512", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE 16 PRO MAX", nVentes: 7, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 669.0, nOffres: 3, couleurs: "Black, Mix, Yellow", stockages: "256", stockDispo: 380 },
    { brand: "APPLE", modele: "IPHONE 16 PRO MAX", nVentes: 7, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", prixHt: 749.0, nOffres: 3, couleurs: "Grey, White, Yellow", stockages: "256", stockDispo: 168 },
    { brand: "APPLE", modele: "IPHONE 16 PRO MAX", nVentes: 7, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 819.0, nOffres: 1, couleurs: "Black", stockages: "256", stockDispo: 38 },
    { brand: "APPLE", modele: "IPHONE 16 PRO MAX", nVentes: 7, source: "RECOMMERCE", gradeTva: "Grade A | Marge (VM)", prixHt: 869.0, nOffres: 1, couleurs: "Grey", stockages: "256", stockDispo: 63 },
    { brand: "APPLE", modele: "IPHONE 13 PRO", nVentes: 6, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 250.0, nOffres: 3, couleurs: "Blue, Gold", stockages: "128, 256, 512", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 13 PRO", nVentes: 6, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 294.0, nOffres: 8, couleurs: "Blue, Gold, Graphite, Green, Silver", stockages: "128, 512, 1024", stockDispo: 15 },
    { brand: "APPLE", modele: "IPHONE 13 PRO", nVentes: 6, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 305.0, nOffres: 2, couleurs: "Blue, Graphite", stockages: "256, 512", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 13 PRO", nVentes: 6, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 322.0, nOffres: 2, couleurs: "Graphite, Silver", stockages: "128", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE 13 PRO", nVentes: 6, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 344.0, nOffres: 3, couleurs: "Blue, Graphite, Green", stockages: "128, 256", stockDispo: 4 },
    { brand: "APPLE", modele: "IPHONE 13 PRO", nVentes: 6, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 365.0, nOffres: 4, couleurs: "Blue, Gold, Graphite, Green", stockages: "128", stockDispo: 4 },
    { brand: "APPLE", modele: "IPHONE 13 PRO", nVentes: 6, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 398.0, nOffres: 2, couleurs: "Blue, Graphite", stockages: "128", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE 13 PRO", nVentes: 6, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 420.0, nOffres: 1, couleurs: "Graphite", stockages: "128", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 13 PRO", nVentes: 6, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", prixHt: 458.0, nOffres: 1, couleurs: "Green", stockages: "128", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 13 PRO", nVentes: 6, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 339.0, nOffres: 2, couleurs: "Black, Blue", stockages: "128", stockDispo: 188 },
    { brand: "APPLE", modele: "IPHONE 13 PRO", nVentes: 6, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 379.0, nOffres: 1, couleurs: "Blue", stockages: "128", stockDispo: 46 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "DIPLI", gradeTva: "Grade C | Tva classique", prixHt: 70.0, nOffres: 22, couleurs: "Argent, Blanc, Noir, Rouge", stockages: "64, 128", stockDispo: 1450 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "DIPLI", gradeTva: "Grade B | Tva sur marge", prixHt: 83.0, nOffres: 4, couleurs: "Noir, Or rose, Rouge", stockages: "64, 128", stockDispo: 52 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "DIPLI", gradeTva: "Grade B | Tva classique", prixHt: 83.0, nOffres: 11, couleurs: "Argent, Blanc, Gris, Noir, Rouge", stockages: "64, 128", stockDispo: 940 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "DIPLI", gradeTva: "Mixte | Tva sur marge", prixHt: 85.0, nOffres: 1, couleurs: "Noir", stockages: "64", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "DIPLI", gradeTva: "Grade C | Tva sur marge", prixHt: 93.0, nOffres: 7, couleurs: "Blanc, Noir, Rouge", stockages: "64, 128", stockDispo: 46 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "DIPLI", gradeTva: "Grade A | Tva classique", prixHt: 95.0, nOffres: 4, couleurs: "Blanc, Noir, Rouge", stockages: "64", stockDispo: 191 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "FOXWAY", gradeTva: "Grade BC | Classique (non marge)", prixHt: 25.0, nOffres: 4, couleurs: "Grey, Silver", stockages: "32, 64", stockDispo: 10 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "FOXWAY", gradeTva: "Grade AB | Classique (non marge)", prixHt: 33.0, nOffres: 4, couleurs: "Grey", stockages: "16, 32, 64", stockDispo: 15 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 45.0, nOffres: 19, couleurs: "Black, Red, White", stockages: "64, 128, 256", stockDispo: 478 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 50.0, nOffres: 11, couleurs: "Black, Red, White", stockages: "64, 128, 256", stockDispo: 52 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 53.0, nOffres: 20, couleurs: "Black, Red, White", stockages: "64, 128, 256", stockDispo: 1396 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 54.0, nOffres: 15, couleurs: "Black, Red, White", stockages: "64, 128", stockDispo: 98 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "FOXWAY", gradeTva: "Grade AB | Marge (VM)", prixHt: 54.0, nOffres: 2, couleurs: "Rose Gold", stockages: "64, 128", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 57.0, nOffres: 22, couleurs: "Black, Red, White", stockages: "64, 128", stockDispo: 1159 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 60.0, nOffres: 8, couleurs: "Black, Red, White", stockages: "64, 128, 256", stockDispo: 24 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 61.0, nOffres: 23, couleurs: "Black, Red, White", stockages: "64, 128, 256", stockDispo: 2891 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 62.0, nOffres: 8, couleurs: "Black, Red, White", stockages: "64, 128, 256", stockDispo: 12 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 66.0, nOffres: 19, couleurs: "Black, Red, White", stockages: "64, 128", stockDispo: 309 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", prixHt: 93.0, nOffres: 5, couleurs: "Black, Red, White", stockages: "64, 128", stockDispo: 6 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "FOXWAY", gradeTva: "Swap | Classique (non marge)", prixHt: 98.0, nOffres: 5, couleurs: "Black, Red, White", stockages: "64, 128", stockDispo: 13 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 99.0, nOffres: 1, couleurs: "Black", stockages: "64", stockDispo: 84 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 110.88, nOffres: 1, couleurs: "Black", stockages: "64", stockDispo: 47 },
    { brand: "APPLE", modele: "IPHONE 15 PLUS", nVentes: 5, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 355.0, nOffres: 2, couleurs: "Black", stockages: "128, 256", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE 15 PLUS", nVentes: 5, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 395.0, nOffres: 4, couleurs: "Black, Blue", stockages: "128, 256, 512", stockDispo: 6 },
    { brand: "APPLE", modele: "IPHONE 15 PLUS", nVentes: 5, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 425.0, nOffres: 6, couleurs: "Black, Blue, Pink", stockages: "128, 256", stockDispo: 17 },
    { brand: "APPLE", modele: "IPHONE 15 PLUS", nVentes: 5, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", prixHt: 429.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 15 PLUS", nVentes: 5, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 464.0, nOffres: 4, couleurs: "Black, Blue, Pink, Yellow", stockages: "128, 256", stockDispo: 5 },
    { brand: "APPLE", modele: "IPHONE 15 PLUS", nVentes: 5, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 475.0, nOffres: 3, couleurs: "Black, Pink", stockages: "128", stockDispo: 4 },
    { brand: "APPLE", modele: "IPHONE 15 PLUS", nVentes: 5, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 486.0, nOffres: 1, couleurs: "Blue", stockages: "512", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 15 PLUS", nVentes: 5, source: "FOXWAY", gradeTva: "Brand New | Classique (non marge)", prixHt: 630.0, nOffres: 1, couleurs: "Yellow", stockages: "128", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 15 PLUS", nVentes: 5, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", prixHt: 479.0, nOffres: 3, couleurs: "Black, Blue, Pink", stockages: "128", stockDispo: 511 },
    { brand: "APPLE", modele: "IPHONE 15 PLUS", nVentes: 5, source: "RECOMMERCE", gradeTva: "Grade A | Marge (VM)", prixHt: 499.0, nOffres: 3, couleurs: "Black, Blue, Pink", stockages: "128", stockDispo: 498 },
    { brand: "APPLE", modele: "IPHONE 11 PRO", nVentes: 5, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 109.0, nOffres: 2, couleurs: "Green, Grey", stockages: "64, 256", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE 11 PRO", nVentes: 5, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 115.0, nOffres: 7, couleurs: "Gold, Green, Grey, Silver", stockages: "64, 256", stockDispo: 9 },
    { brand: "APPLE", modele: "IPHONE 11 PRO", nVentes: 5, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 120.0, nOffres: 2, couleurs: "Gold, Green", stockages: "64, 256", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE 11 PRO", nVentes: 5, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 120.0, nOffres: 1, couleurs: "Grey", stockages: "256", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 11 PRO", nVentes: 5, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 120.0, nOffres: 1, couleurs: "Green", stockages: "64", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 11 PRO", nVentes: 5, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 126.0, nOffres: 4, couleurs: "Green, Grey", stockages: "64, 256, 512", stockDispo: 4 },
    { brand: "APPLE", modele: "IPHONE 11 PRO", nVentes: 5, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 155.0, nOffres: 1, couleurs: "Green", stockages: "512", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 11 PRO", nVentes: 5, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 205.0, nOffres: 1, couleurs: "Green", stockages: "64", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 11 PRO", nVentes: 5, source: "FOXWAY", gradeTva: "Swap | Classique (non marge)", prixHt: 224.0, nOffres: 2, couleurs: "Gold", stockages: "64, 512", stockDispo: 4 },
    { brand: "APPLE", modele: "IPHONE XR", nVentes: 5, source: "DIPLI", gradeTva: "Grade C | Tva classique", prixHt: 104.0, nOffres: 3, couleurs: "Blanc, Noir", stockages: "64", stockDispo: 27 },
    { brand: "APPLE", modele: "IPHONE XR", nVentes: 5, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 64.0, nOffres: 1, couleurs: "Black", stockages: "64", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE XR", nVentes: 5, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 75.0, nOffres: 3, couleurs: "Black", stockages: "64", stockDispo: 11 },
    { brand: "APPLE", modele: "IPHONE XR", nVentes: 5, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 77.0, nOffres: 1, couleurs: "Black", stockages: "64", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE XR", nVentes: 5, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 85.0, nOffres: 2, couleurs: "Black, White", stockages: "64", stockDispo: 8 },
    { brand: "APPLE", modele: "IPHONE XR", nVentes: 5, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 88.0, nOffres: 1, couleurs: "Red", stockages: "64", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE XR", nVentes: 5, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 90.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 14 PLUS", nVentes: 5, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 278.0, nOffres: 3, couleurs: "Black", stockages: "128, 256", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 14 PLUS", nVentes: 5, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 285.0, nOffres: 3, couleurs: "Black, Red", stockages: "128, 256, 512", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 14 PLUS", nVentes: 5, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 310.0, nOffres: 3, couleurs: "Purple, White", stockages: "128", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 14 PLUS", nVentes: 5, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 312.0, nOffres: 5, couleurs: "Black, Blue, Purple, White", stockages: "128", stockDispo: 6 },
    { brand: "APPLE", modele: "IPHONE 14 PLUS", nVentes: 5, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 324.0, nOffres: 10, couleurs: "Black, Purple, Red, White, Yellow", stockages: "128, 256, 512", stockDispo: 61 },
    { brand: "APPLE", modele: "IPHONE 14 PLUS", nVentes: 5, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 361.0, nOffres: 5, couleurs: "Purple, Red, White, Yellow", stockages: "128, 256", stockDispo: 11 },
    { brand: "APPLE", modele: "IPHONE 14 PLUS", nVentes: 5, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 394.0, nOffres: 10, couleurs: "Black, Purple, Red, White, Yellow", stockages: "128, 256, 512", stockDispo: 34 },
    { brand: "APPLE", modele: "IPHONE 14 PLUS", nVentes: 5, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", prixHt: 415.0, nOffres: 3, couleurs: "Purple, White", stockages: "128, 256", stockDispo: 5 },
    { brand: "APPLE", modele: "IPHONE 14 PLUS", nVentes: 5, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 329.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 149 },
    { brand: "APPLE", modele: "IPHONE 14 PLUS", nVentes: 5, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 349.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 125 },
    { brand: "APPLE", modele: "IPHONE 14 PLUS", nVentes: 5, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", prixHt: 369.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 32 },
    { brand: "SAMSUNG", modele: "GALAXY A20E", nVentes: 5, source: "DIPLI", gradeTva: "Grade B | Tva classique", prixHt: 93.0, nOffres: 1, couleurs: "Bleu", stockages: "32", stockDispo: 1 },
    { brand: "SAMSUNG", modele: "GALAXY A20E", nVentes: 5, source: "DIPLI", gradeTva: "Grade B | Tva sur marge", prixHt: 94.0, nOffres: 2, couleurs: "Bleu, Orange", stockages: "32", stockDispo: 2 },
    { brand: "SAMSUNG", modele: "GALAXY S23 ULTRA", nVentes: 5, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 439.0, nOffres: 1, couleurs: "Black", stockages: "512", stockDispo: 35 },
    { brand: "APPLE", modele: "IPHONE 16 PRO", nVentes: 5, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 630.0, nOffres: 3, couleurs: "Beige, Black, White", stockages: "128, 256", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 16 PRO", nVentes: 5, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 665.0, nOffres: 1, couleurs: "Beige", stockages: "256", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 16 PRO", nVentes: 5, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 690.0, nOffres: 10, couleurs: "Beige, Black, Grey, White", stockages: "128, 256, 512", stockDispo: 16 },
    { brand: "APPLE", modele: "IPHONE 16 PRO", nVentes: 5, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 750.0, nOffres: 8, couleurs: "Beige, Grey, White", stockages: "128, 256, 1024", stockDispo: 19 },
    { brand: "APPLE", modele: "IPHONE 16 PRO", nVentes: 5, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 753.0, nOffres: 3, couleurs: "Beige, Black, Grey", stockages: "128, 256", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 16 PRO", nVentes: 5, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 770.0, nOffres: 5, couleurs: "Beige, Grey, White", stockages: "128, 256", stockDispo: 8 },
    { brand: "APPLE", modele: "IPHONE 16 PRO", nVentes: 5, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 818.0, nOffres: 3, couleurs: "Beige, Grey, White", stockages: "128", stockDispo: 5 },
    { brand: "APPLE", modele: "IPHONE 16 PRO", nVentes: 5, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", prixHt: 840.0, nOffres: 2, couleurs: "Beige, White", stockages: "128", stockDispo: 4 },
    { brand: "APPLE", modele: "IPHONE 16 PRO", nVentes: 5, source: "FOXWAY", gradeTva: "Brand New | Classique (non marge)", prixHt: 930.0, nOffres: 1, couleurs: "Beige", stockages: "256", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 16 PRO", nVentes: 5, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 699.0, nOffres: 2, couleurs: "Black, Yellow", stockages: "128", stockDispo: 169 },
    { brand: "APPLE", modele: "IPHONE 16 PRO", nVentes: 5, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 739.0, nOffres: 2, couleurs: "Black, Yellow", stockages: "128", stockDispo: 156 },
    { brand: "SAMSUNG", modele: "GALAXY S21", nVentes: 4, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 162.0, nOffres: 1, couleurs: "Grey", stockages: "128", stockDispo: 135 },
    { brand: "SAMSUNG", modele: "GALAXY S21", nVentes: 4, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 181.44, nOffres: 1, couleurs: "Grey", stockages: "128", stockDispo: 59 },
    { brand: "APPLE", modele: "IPHONE 12 PRO MAX", nVentes: 4, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 186.0, nOffres: 1, couleurs: "Blue", stockages: "128", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 12 PRO MAX", nVentes: 4, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 319.0, nOffres: 1, couleurs: "Blue", stockages: "128", stockDispo: 172 },
    { brand: "APPLE", modele: "IPHONE 12 PRO MAX", nVentes: 4, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 332.64, nOffres: 1, couleurs: "Blue", stockages: "128", stockDispo: 139 },
    { brand: "SAMSUNG", modele: "GALAXY A14", nVentes: 4, source: "DIPLI", gradeTva: "Grade C | Tva sur marge", prixHt: 92.0, nOffres: 6, couleurs: "Argent, Noir", stockages: "64, 128", stockDispo: 22 },
    { brand: "SAMSUNG", modele: "GALAXY A14", nVentes: 4, source: "DIPLI", gradeTva: "Grade B | Tva classique", prixHt: 93.0, nOffres: 4, couleurs: "Noir, Vert", stockages: "64", stockDispo: 8 },
    { brand: "SAMSUNG", modele: "GALAXY A14", nVentes: 4, source: "DIPLI", gradeTva: "Grade B | Tva sur marge", prixHt: 97.0, nOffres: 2, couleurs: "Noir", stockages: "64", stockDispo: 16 },
    { brand: "SAMSUNG", modele: "GALAXY A14", nVentes: 4, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 81.0, nOffres: 2, couleurs: "Black", stockages: "64", stockDispo: 88 },
    { brand: "SAMSUNG", modele: "GALAXY A14", nVentes: 4, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 90.72, nOffres: 1, couleurs: "Black", stockages: "64", stockDispo: 56 },
    { brand: "SAMSUNG", modele: "GALAXY A14", nVentes: 4, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", prixHt: 99.0, nOffres: 1, couleurs: "Black", stockages: "64", stockDispo: 32 },
    { brand: "SAMSUNG", modele: "GALAXY S23", nVentes: 4, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 289.0, nOffres: 6, couleurs: "Black, Green, Purple, White", stockages: "128, 256", stockDispo: 1323 },
    { brand: "SAMSUNG", modele: "GALAXY S23", nVentes: 4, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 319.0, nOffres: 5, couleurs: "Black, Green, Purple, White", stockages: "128, 256", stockDispo: 1089 },
    { brand: "SAMSUNG", modele: "GALAXY S23", nVentes: 4, source: "RECOMMERCE", gradeTva: "Grade A | Marge (VM)", prixHt: 359.0, nOffres: 3, couleurs: "Black, Green, Purple", stockages: "128, 256", stockDispo: 184 },
    { brand: "SAMSUNG", modele: "GALAXY A32", nVentes: 4, source: "DIPLI", gradeTva: "Grade C | Tva classique", prixHt: 82.0, nOffres: 2, couleurs: "Noir", stockages: "64, 128", stockDispo: 4 },
    { brand: "SAMSUNG", modele: "GALAXY A32", nVentes: 4, source: "DIPLI", gradeTva: "Grade C | Tva sur marge", prixHt: 88.0, nOffres: 2, couleurs: "Blanc", stockages: "128", stockDispo: 2 },
    { brand: "SAMSUNG", modele: "GALAXY A32", nVentes: 4, source: "DIPLI", gradeTva: "Grade B | Tva classique", prixHt: 88.0, nOffres: 3, couleurs: "Noir", stockages: "64, 128", stockDispo: 15 },
    { brand: "SAMSUNG", modele: "GALAXY A32", nVentes: 4, source: "DIPLI", gradeTva: "Grade A | Tva classique", prixHt: 109.0, nOffres: 1, couleurs: "Noir", stockages: "64", stockDispo: 15 },
    { brand: "XIAOMI", modele: "REDMI 14C", nVentes: 4, source: "DIPLI", gradeTva: "Grade C | Tva sur marge", prixHt: 88.0, nOffres: 1, couleurs: "Bleu", stockages: "128", stockDispo: 1 },
    { brand: "XIAOMI", modele: "REDMI 14C", nVentes: 4, source: "FOXWAY", gradeTva: "Grade BC | Classique (non marge)", prixHt: 60.0, nOffres: 1, couleurs: "Blue", stockages: "128", stockDispo: 1 },
    { brand: "XIAOMI", modele: "REDMI 14C", nVentes: 4, source: "FOXWAY", gradeTva: "Grade BC | Marge (VM)", prixHt: 66.0, nOffres: 1, couleurs: "Blue", stockages: "128", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 17 PRO", nVentes: 4, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 960.0, nOffres: 2, couleurs: "Blue", stockages: "256, 1024", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 17 PRO", nVentes: 4, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 980.0, nOffres: 6, couleurs: "Blue, Orange, Silver", stockages: "256, 512, 1024", stockDispo: 8 },
    { brand: "APPLE", modele: "IPHONE 17 PRO", nVentes: 4, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 990.0, nOffres: 12, couleurs: "Blue, Orange, Silver", stockages: "256, 512, 1024", stockDispo: 40 },
    { brand: "APPLE", modele: "IPHONE 17 PRO", nVentes: 4, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 1120.0, nOffres: 1, couleurs: "Silver", stockages: "512", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 17 PRO", nVentes: 4, source: "FOXWAY", gradeTva: "Brand New | Classique (non marge)", prixHt: 1450.0, nOffres: 1, couleurs: "Orange", stockages: "1024", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 17 PRO MAX", nVentes: 4, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 1070.0, nOffres: 1, couleurs: "Silver", stockages: "256", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 17 PRO MAX", nVentes: 4, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 1085.0, nOffres: 3, couleurs: "Blue, Silver", stockages: "256, 512, 2048", stockDispo: 8 },
    { brand: "APPLE", modele: "IPHONE 17 PRO MAX", nVentes: 4, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 1100.0, nOffres: 3, couleurs: "Blue, Orange, Silver", stockages: "256, 2048", stockDispo: 6 },
    { brand: "APPLE", modele: "IPHONE 17 PRO MAX", nVentes: 4, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 1199.0, nOffres: 2, couleurs: "Blue, Silver", stockages: "256, 512", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE 17 PRO MAX", nVentes: 4, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 1485.0, nOffres: 6, couleurs: "Blue, Orange, Silver", stockages: "1024, 2048", stockDispo: 8 },
    { brand: "APPLE", modele: "IPHONE 17 PRO MAX", nVentes: 4, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 1520.0, nOffres: 2, couleurs: "Blue", stockages: "1024, 2048", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 17 PRO MAX", nVentes: 4, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", prixHt: 2001.0, nOffres: 1, couleurs: "Blue", stockages: "2048", stockDispo: 1 },
    { brand: "SAMSUNG", modele: "GALAXY S23 FE", nVentes: 3, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 219.0, nOffres: 3, couleurs: "Black, Green", stockages: "128, 256", stockDispo: 285 },
    { brand: "SAMSUNG", modele: "GALAXY S23 FE", nVentes: 3, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", prixHt: 239.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 206 },
    { brand: "SAMSUNG", modele: "GALAXY S23 FE", nVentes: 3, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 279.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 169 },
    { brand: "SAMSUNG", modele: "GALAXY S23 FE", nVentes: 3, source: "RECOMMERCE", gradeTva: "Grade A | Marge (VM)", prixHt: 309.0, nOffres: 2, couleurs: "Black, Green", stockages: "128", stockDispo: 401 },
    { brand: "APPLE", modele: "IPHONE 12 MINI", nVentes: 3, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 100.0, nOffres: 5, couleurs: "Black, Blue, Green, Red", stockages: "64, 128, 256", stockDispo: 8 },
    { brand: "APPLE", modele: "IPHONE 12 MINI", nVentes: 3, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 109.0, nOffres: 4, couleurs: "Black, Blue, White", stockages: "64", stockDispo: 6 },
    { brand: "APPLE", modele: "IPHONE 12 MINI", nVentes: 3, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 120.0, nOffres: 9, couleurs: "Black, Blue, White", stockages: "64, 128", stockDispo: 10 },
    { brand: "APPLE", modele: "IPHONE 12 MINI", nVentes: 3, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 128.0, nOffres: 4, couleurs: "Black, Green, Red, White", stockages: "64, 128", stockDispo: 4 },
    { brand: "APPLE", modele: "IPHONE 12 MINI", nVentes: 3, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 130.0, nOffres: 8, couleurs: "Black, Blue, Green, Purple, Red, White", stockages: "64, 128", stockDispo: 10 },
    { brand: "APPLE", modele: "IPHONE 12 MINI", nVentes: 3, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 141.0, nOffres: 5, couleurs: "Black, Blue, Green, Red, White", stockages: "64", stockDispo: 6 },
    { brand: "APPLE", modele: "IPHONE 12 MINI", nVentes: 3, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 142.0, nOffres: 2, couleurs: "Blue, Purple", stockages: "64", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE 12 MINI", nVentes: 3, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 146.0, nOffres: 5, couleurs: "Black, Red, White", stockages: "64, 128", stockDispo: 25 },
    { brand: "APPLE", modele: "IPHONE 12 MINI", nVentes: 3, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 246.0, nOffres: 1, couleurs: "Green", stockages: "256", stockDispo: 1 },
    { brand: "SAMSUNG", modele: "GALAXY A34", nVentes: 3, source: "DIPLI", gradeTva: "Grade C | Tva sur marge", prixHt: 84.0, nOffres: 1, couleurs: "Mixte", stockages: "128", stockDispo: 1 },
    { brand: "SAMSUNG", modele: "GALAXY A34", nVentes: 3, source: "DIPLI", gradeTva: "Grade C | Tva classique", prixHt: 99.0, nOffres: 1, couleurs: "Noir", stockages: "128", stockDispo: 6 },
    { brand: "SAMSUNG", modele: "GALAXY A12", nVentes: 3, source: "DIPLI", gradeTva: "Grade B | Tva sur marge", prixHt: 94.0, nOffres: 1, couleurs: "Noir", stockages: "64", stockDispo: 1 },
    { brand: "SAMSUNG", modele: "GALAXY A53", nVentes: 3, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 135.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 68 },
    { brand: "SAMSUNG", modele: "GALAXY A53", nVentes: 3, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 151.2, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 57 },
    { brand: "APPLE", modele: "IPHONE 16E", nVentes: 2, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 388.0, nOffres: 2, couleurs: "Black", stockages: "256", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE 16E", nVentes: 2, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 410.0, nOffres: 7, couleurs: "Black, White", stockages: "128, 256, 512", stockDispo: 23 },
    { brand: "APPLE", modele: "IPHONE 16E", nVentes: 2, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 420.0, nOffres: 1, couleurs: "White", stockages: "256", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 16E", nVentes: 2, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 423.0, nOffres: 1, couleurs: "White", stockages: "256", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 16E", nVentes: 2, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 442.0, nOffres: 1, couleurs: "Black", stockages: "256", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 16E", nVentes: 2, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 455.0, nOffres: 3, couleurs: "Black, White", stockages: "256", stockDispo: 8 },
    { brand: "APPLE", modele: "IPHONE 16E", nVentes: 2, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 480.0, nOffres: 1, couleurs: "Black", stockages: "256", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 16E", nVentes: 2, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", prixHt: 524.0, nOffres: 1, couleurs: "Black", stockages: "256", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 16E", nVentes: 2, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 419.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 93 },
    { brand: "APPLE", modele: "IPHONE 16E", nVentes: 2, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", prixHt: 449.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 432 },
    { brand: "APPLE", modele: "IPHONE 16E", nVentes: 2, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 469.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 45 },
    { brand: "SAMSUNG", modele: "GALAXY S22 ULTRA", nVentes: 2, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 359.0, nOffres: 2, couleurs: "Black, Marron", stockages: "128, 256", stockDispo: 119 },
    { brand: "SAMSUNG", modele: "GALAXY S22 ULTRA", nVentes: 2, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 402.08, nOffres: 2, couleurs: "Black, Marron", stockages: "128, 256", stockDispo: 101 },
    { brand: "GOOGLE", modele: "PIXEL 6", nVentes: 2, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 93.0, nOffres: 2, couleurs: "Black, Orange", stockages: "128", stockDispo: 2 },
    { brand: "GOOGLE", modele: "PIXEL 6", nVentes: 2, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 99.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 1 },
    { brand: "GOOGLE", modele: "PIXEL 6", nVentes: 2, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 130.0, nOffres: 1, couleurs: "Green", stockages: "128", stockDispo: 1 },
    { brand: "GOOGLE", modele: "PIXEL 6", nVentes: 2, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 160.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 1 },
    { brand: "SAMSUNG", modele: "GALAXY A23", nVentes: 2, source: "DIPLI", gradeTva: "Grade C | Tva sur marge", prixHt: 77.0, nOffres: 1, couleurs: "Mixte", stockages: "128", stockDispo: 1 },
    { brand: "SAMSUNG", modele: "GALAXY A23", nVentes: 2, source: "DIPLI", gradeTva: "Grade C | Tva classique", prixHt: 89.0, nOffres: 1, couleurs: "Orange", stockages: "64", stockDispo: 1 },
    { brand: "SAMSUNG", modele: "GALAXY A50", nVentes: 2, source: "DIPLI", gradeTva: "Grade C | Tva classique", prixHt: 82.0, nOffres: 2, couleurs: "Noir", stockages: "64, 128", stockDispo: 2 },
    { brand: "SAMSUNG", modele: "GALAXY A50", nVentes: 2, source: "DIPLI", gradeTva: "Grade C | Tva sur marge", prixHt: 94.0, nOffres: 2, couleurs: "Bleu, Orange", stockages: "128", stockDispo: 2 },
    { brand: "SAMSUNG", modele: "GALAXY A50", nVentes: 2, source: "DIPLI", gradeTva: "Grade B | Tva classique", prixHt: 104.0, nOffres: 2, couleurs: "Noir, Orange", stockages: "128", stockDispo: 2 },
    { brand: "SAMSUNG", modele: "GALAXY A50", nVentes: 2, source: "DIPLI", gradeTva: "Grade B | Tva sur marge", prixHt: 112.0, nOffres: 1, couleurs: "Blanc", stockages: "128", stockDispo: 1 },
    { brand: "SAMSUNG", modele: "GALAXY A54", nVentes: 2, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 189.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 181 },
    { brand: "SAMSUNG", modele: "GALAXY A54", nVentes: 2, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 211.68, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 157 },
    { brand: "SAMSUNG", modele: "GALAXY A40", nVentes: 2, source: "DIPLI", gradeTva: "Grade B | Tva classique", prixHt: 93.0, nOffres: 2, couleurs: "Blanc, Noir", stockages: "64", stockDispo: 3 },
    { brand: "SAMSUNG", modele: "GALAXY A40", nVentes: 2, source: "DIPLI", gradeTva: "Grade B | Tva sur marge", prixHt: 100.0, nOffres: 2, couleurs: "Blanc, Noir", stockages: "64", stockDispo: 4 },
    { brand: "HONOR", modele: "200 SMART", nVentes: 2, source: "DIPLI", gradeTva: "Grade C | Tva classique", prixHt: 100.0, nOffres: 1, couleurs: "Noir", stockages: "256", stockDispo: 1 },
    { brand: "HONOR", modele: "200 SMART", nVentes: 2, source: "FOXWAY", gradeTva: "Grade BC | Marge (VM)", prixHt: 88.0, nOffres: 1, couleurs: "Black", stockages: "256", stockDispo: 1 },
    { brand: "HONOR", modele: "200 SMART", nVentes: 2, source: "FOXWAY", gradeTva: "Grade AB | Marge (VM)", prixHt: 104.0, nOffres: 2, couleurs: "Black, Green", stockages: "256", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE X", nVentes: 2, source: "DIPLI", gradeTva: "Grade C | Tva sur marge", prixHt: 112.0, nOffres: 2, couleurs: "Gris sideral", stockages: "64", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE X", nVentes: 2, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 65.0, nOffres: 1, couleurs: "Grey", stockages: "64", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE X", nVentes: 2, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 85.0, nOffres: 1, couleurs: "Grey", stockages: "64", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE X", nVentes: 2, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 88.0, nOffres: 2, couleurs: "Grey, Silver", stockages: "256", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE X", nVentes: 2, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 88.0, nOffres: 2, couleurs: "Grey", stockages: "64", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE X", nVentes: 2, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 90.0, nOffres: 1, couleurs: "Silver", stockages: "256", stockDispo: 3 },
    { brand: "XIAOMI", modele: "REDMI 15C", nVentes: 2, source: "FOXWAY", gradeTva: "Grade AB | Classique (non marge)", prixHt: 70.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 1 },
    { brand: "XIAOMI", modele: "13T", nVentes: 2, source: "DIPLI", gradeTva: "Grade B | Tva classique", prixHt: 87.0, nOffres: 1, couleurs: "Noir", stockages: "256", stockDispo: 2 },
    { brand: "XIAOMI", modele: "13T", nVentes: 2, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 207.0, nOffres: 1, couleurs: "Black", stockages: "256", stockDispo: 61 },
    { brand: "XIAOMI", modele: "13T", nVentes: 2, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", prixHt: 225.0, nOffres: 1, couleurs: "Black", stockages: "256", stockDispo: 77 },
    { brand: "XIAOMI", modele: "13T", nVentes: 2, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 231.84, nOffres: 1, couleurs: "Black", stockages: "256", stockDispo: 37 },
    { brand: "XIAOMI", modele: "13T", nVentes: 2, source: "RECOMMERCE", gradeTva: "Grade A | Marge (VM)", prixHt: 252.0, nOffres: 1, couleurs: "Black", stockages: "256", stockDispo: 31 },
    { brand: "APPLE", modele: "IPHONE 17", nVentes: 2, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 675.0, nOffres: 6, couleurs: "Black, Blue, Green, Purple, White", stockages: "256, 512", stockDispo: 20 },
    { brand: "APPLE", modele: "IPHONE 17", nVentes: 2, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 685.0, nOffres: 14, couleurs: "Black, Blue, Green, Purple, White", stockages: "256, 512", stockDispo: 219 },
    { brand: "APPLE", modele: "IPHONE 17", nVentes: 2, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 690.0, nOffres: 2, couleurs: "Blue, Green", stockages: "256", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 17", nVentes: 2, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 705.0, nOffres: 4, couleurs: "Black, Blue, Green", stockages: "256", stockDispo: 5 },
    { brand: "APPLE", modele: "IPHONE 17", nVentes: 2, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 736.0, nOffres: 5, couleurs: "Black, Blue, Green, Purple", stockages: "256", stockDispo: 5 },
    { brand: "APPLE", modele: "IPHONE 17", nVentes: 2, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", prixHt: 791.0, nOffres: 2, couleurs: "Black, Blue", stockages: "256, 512", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 17", nVentes: 2, source: "FOXWAY", gradeTva: "Brand New | Classique (non marge)", prixHt: 970.0, nOffres: 4, couleurs: "Blue, Green, Purple, White", stockages: "512", stockDispo: 11 },
    { brand: "APPLE", modele: "IPHONE 7", nVentes: 1, source: "DIPLI", gradeTva: "Grade C | Tva sur marge", prixHt: 83.0, nOffres: 2, couleurs: "Noir", stockages: "256", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 7", nVentes: 1, source: "DIPLI", gradeTva: "Grade B | Tva classique", prixHt: 85.0, nOffres: 2, couleurs: "Argent, Noir", stockages: "128", stockDispo: 11 },
    { brand: "APPLE", modele: "IPHONE 7", nVentes: 1, source: "DIPLI", gradeTva: "Grade B | Tva sur marge", prixHt: 85.0, nOffres: 3, couleurs: "Noir, Or rose, Rouge", stockages: "128", stockDispo: 5 },
    { brand: "APPLE", modele: "IPHONE 7", nVentes: 1, source: "FOXWAY", gradeTva: "Grade BC | Classique (non marge)", prixHt: 39.0, nOffres: 11, couleurs: "Black, Gold, Jet Black, Red, Rose Gold, Silver", stockages: "32, 128, 256", stockDispo: 52 },
    { brand: "APPLE", modele: "IPHONE 7", nVentes: 1, source: "FOXWAY", gradeTva: "Grade AB | Marge (VM)", prixHt: 42.0, nOffres: 12, couleurs: "Black, Gold, Red, Rose Gold, Silver", stockages: "32, 128", stockDispo: 41 },
    { brand: "APPLE", modele: "IPHONE 7", nVentes: 1, source: "FOXWAY", gradeTva: "Grade BC | Marge (VM)", prixHt: 43.0, nOffres: 15, couleurs: "Black, Gold, Jet Black, Red, Rose Gold, Silver", stockages: "32, 128, 256", stockDispo: 145 },
    { brand: "APPLE", modele: "IPHONE 7", nVentes: 1, source: "FOXWAY", gradeTva: "Grade AB | Classique (non marge)", prixHt: 50.0, nOffres: 7, couleurs: "Black, Gold, Rose Gold, Silver", stockages: "32, 128", stockDispo: 39 },
    { brand: "SAMSUNG", modele: "GALAXY A05", nVentes: 1, source: "DIPLI", gradeTva: "Grade C | Tva sur marge", prixHt: 100.0, nOffres: 1, couleurs: "Noir", stockages: "128", stockDispo: 1 },
    { brand: "XIAOMI", modele: "REDMI A3", nVentes: 1, source: "DIPLI", gradeTva: "Neuf | Tva classique", prixHt: 86.0, nOffres: 2, couleurs: "Noir", stockages: "64, 128", stockDispo: 20 },
    { brand: "HUAWEI", modele: "P30 PRO", nVentes: 1, source: "FOXWAY", gradeTva: "Grade BC | Marge (VM)", prixHt: 131.0, nOffres: 2, couleurs: "Black, Teal", stockages: "128", stockDispo: 3 },
    { brand: "HUAWEI", modele: "P30 PRO", nVentes: 1, source: "FOXWAY", gradeTva: "Grade AB | Marge (VM)", prixHt: 191.0, nOffres: 5, couleurs: "Black, Blue, Silver, Teal, Twilight", stockages: "128, 256", stockDispo: 8 },
    { brand: "HUAWEI", modele: "MATE 20 PRO", nVentes: 1, source: "FOXWAY", gradeTva: "Grade BC | Classique (non marge)", prixHt: 95.0, nOffres: 1, couleurs: "Blue", stockages: "128", stockDispo: 1 },
    { brand: "HUAWEI", modele: "MATE 20 PRO", nVentes: 1, source: "FOXWAY", gradeTva: "Grade BC | Marge (VM)", prixHt: 104.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 2 },
    { brand: "HUAWEI", modele: "MATE 20 PRO", nVentes: 1, source: "FOXWAY", gradeTva: "Grade AB | Marge (VM)", prixHt: 164.0, nOffres: 1, couleurs: "Blue", stockages: "128", stockDispo: 1 },
    { brand: "SAMSUNG", modele: "GALAXY A13", nVentes: 1, source: "DIPLI", gradeTva: "Grade C | Tva classique", prixHt: 82.0, nOffres: 6, couleurs: "Bleu, Noir", stockages: "64, 128", stockDispo: 8 },
    { brand: "SAMSUNG", modele: "GALAXY A13", nVentes: 1, source: "DIPLI", gradeTva: "Grade C | Tva sur marge", prixHt: 88.0, nOffres: 4, couleurs: "Bleu, Mixte, Noir", stockages: "64, 128", stockDispo: 4 },
    { brand: "SAMSUNG", modele: "GALAXY A13", nVentes: 1, source: "DIPLI", gradeTva: "Grade B | Tva classique", prixHt: 96.0, nOffres: 3, couleurs: "Blanc, Bleu, Noir", stockages: "64", stockDispo: 5 },
    { brand: "SAMSUNG", modele: "GALAXY A13", nVentes: 1, source: "DIPLI", gradeTva: "Grade B | Tva sur marge", prixHt: 99.0, nOffres: 4, couleurs: "Blanc, Noir", stockages: "64", stockDispo: 4 },
    { brand: "SAMSUNG", modele: "GALAXY A13", nVentes: 1, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 90.0, nOffres: 1, couleurs: "Black", stockages: "64", stockDispo: 112 },
    { brand: "SAMSUNG", modele: "GALAXY A13", nVentes: 1, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 100.8, nOffres: 1, couleurs: "Black", stockages: "64", stockDispo: 107 },
    { brand: "XIAOMI", modele: "15T", nVentes: 1, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 327.0, nOffres: 1, couleurs: "Black", stockages: "256", stockDispo: 1 },
    { brand: "XIAOMI", modele: "15T", nVentes: 1, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", prixHt: 423.0, nOffres: 1, couleurs: "Black", stockages: "256", stockDispo: 32 },
    { brand: "HUAWEI", modele: "P20 LITE", nVentes: 1, source: "DIPLI", gradeTva: "Grade C | Tva sur marge", prixHt: 113.0, nOffres: 1, couleurs: "Noir", stockages: "64", stockDispo: 2 },
    { brand: "HUAWEI", modele: "P20 LITE", nVentes: 1, source: "FOXWAY", gradeTva: "Grade BC | Classique (non marge)", prixHt: 35.0, nOffres: 1, couleurs: "Black", stockages: "64", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE XS MAX", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 99.0, nOffres: 3, couleurs: "Gold, Grey", stockages: "64, 256, 512", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE XS MAX", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 109.0, nOffres: 3, couleurs: "Gold, Grey, Silver", stockages: "64, 512", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE XS MAX", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 110.0, nOffres: 1, couleurs: "Gold", stockages: "64", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE XS MAX", nVentes: 1, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 130.0, nOffres: 2, couleurs: "Gold, Grey", stockages: "64", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE XS MAX", nVentes: 1, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 150.0, nOffres: 2, couleurs: "Gold, Grey", stockages: "64, 512", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE XS MAX", nVentes: 1, source: "FOXWAY", gradeTva: "Swap | Classique (non marge)", prixHt: 163.0, nOffres: 9, couleurs: "Gold, Grey, Silver", stockages: "64, 256, 512", stockDispo: 20 },
    { brand: "APPLE", modele: "IPHONE XS MAX", nVentes: 1, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 164.0, nOffres: 1, couleurs: "Gold", stockages: "256", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE XS MAX", nVentes: 1, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", prixHt: 251.0, nOffres: 1, couleurs: "Grey", stockages: "512", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE AIR", nVentes: 1, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 560.0, nOffres: 5, couleurs: "Black, Blue, Gold", stockages: "256, 512, 1024", stockDispo: 6 },
    { brand: "APPLE", modele: "IPHONE AIR", nVentes: 1, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 611.0, nOffres: 3, couleurs: "Black, Blue, White", stockages: "256, 1024", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE AIR", nVentes: 1, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 627.0, nOffres: 2, couleurs: "Black", stockages: "256, 1024", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE AIR", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 633.0, nOffres: 1, couleurs: "White", stockages: "512", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE AIR", nVentes: 1, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 661.0, nOffres: 7, couleurs: "Black, Blue, Gold, White", stockages: "512, 1024", stockDispo: 13 },
    { brand: "APPLE", modele: "IPHONE AIR", nVentes: 1, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 677.0, nOffres: 5, couleurs: "Black, Blue, Gold", stockages: "512, 1024", stockDispo: 8 },
    { brand: "APPLE", modele: "IPHONE AIR", nVentes: 1, source: "FOXWAY", gradeTva: "Brand New | Classique (non marge)", prixHt: 795.0, nOffres: 1, couleurs: "Gold", stockages: "512", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE AIR", nVentes: 1, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", prixHt: 991.0, nOffres: 2, couleurs: "Blue, White", stockages: "1024", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE AIR", nVentes: 1, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", prixHt: 769.0, nOffres: 2, couleurs: "Black, Blue", stockages: "256", stockDispo: 204 },
    { brand: "APPLE", modele: "IPHONE AIR", nVentes: 1, source: "RECOMMERCE", gradeTva: "Grade A | Marge (VM)", prixHt: 799.0, nOffres: 2, couleurs: "Black, Blue", stockages: "256", stockDispo: 108 },
    { brand: "SAMSUNG", modele: "GALAXY Z FOLD6", nVentes: 1, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", prixHt: 756.0, nOffres: 1, couleurs: "Grey", stockages: "256", stockDispo: 349 },
    { brand: "SAMSUNG", modele: "GALAXY S24", nVentes: 1, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 329.0, nOffres: 5, couleurs: "Black, Grey, Purple", stockages: "128, 256", stockDispo: 749 },
    { brand: "SAMSUNG", modele: "GALAXY S24", nVentes: 1, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", prixHt: 349.0, nOffres: 2, couleurs: "Black, Purple", stockages: "128", stockDispo: 98 },
    { brand: "SAMSUNG", modele: "GALAXY S24", nVentes: 1, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 359.0, nOffres: 5, couleurs: "Black, Grey, Purple", stockages: "128, 256", stockDispo: 701 },
    { brand: "SAMSUNG", modele: "GALAXY S24", nVentes: 1, source: "RECOMMERCE", gradeTva: "Grade A | Marge (VM)", prixHt: 399.0, nOffres: 6, couleurs: "Black, Grey, Purple, Yellow", stockages: "128, 256", stockDispo: 689 },
    { brand: "XIAOMI", modele: "REDMI 13C", nVentes: 1, source: "DIPLI", gradeTva: "Grade A | Tva classique", prixHt: 79.0, nOffres: 2, couleurs: "Noir", stockages: "128", stockDispo: 3 },
    { brand: "XIAOMI", modele: "REDMI 13C", nVentes: 1, source: "DIPLI", gradeTva: "Grade C | Tva classique", prixHt: 99.0, nOffres: 1, couleurs: "Noir", stockages: "128", stockDispo: 1 },
    { brand: "SAMSUNG", modele: "GALAXY S21 FE", nVentes: 1, source: "DIPLI", gradeTva: "Grade C | Tva classique", prixHt: 100.82, nOffres: 1, couleurs: "Mixte", stockages: "128", stockDispo: 1 },
    { brand: "SAMSUNG", modele: "GALAXY S21 FE", nVentes: 1, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 157.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 98 },
    { brand: "SAMSUNG", modele: "GALAXY S21 FE", nVentes: 1, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 175.84, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 65 },
    { brand: "SAMSUNG", modele: "GALAXY A52S", nVentes: 1, source: "DIPLI", gradeTva: "Grade A | Tva classique", prixHt: 77.0, nOffres: 1, couleurs: "Noir", stockages: "256", stockDispo: 2 },
    { brand: "SAMSUNG", modele: "GALAXY A52S", nVentes: 1, source: "DIPLI", gradeTva: "Grade C | Tva classique", prixHt: 98.0, nOffres: 5, couleurs: "Blanc, Noir, Vert", stockages: "128", stockDispo: 5 },
    { brand: "APPLE", modele: "IPHONE 8", nVentes: 1, source: "DIPLI", gradeTva: "Grade C | Tva classique", prixHt: 87.0, nOffres: 3, couleurs: "Gris sideral, Or", stockages: "64, 256", stockDispo: 5 },
    { brand: "APPLE", modele: "IPHONE 8", nVentes: 1, source: "DIPLI", gradeTva: "Grade B | Tva classique", prixHt: 89.0, nOffres: 4, couleurs: "Argent, Gris sideral, Or", stockages: "64", stockDispo: 18 },
    { brand: "APPLE", modele: "IPHONE 8", nVentes: 1, source: "DIPLI", gradeTva: "Grade A | Tva classique", prixHt: 93.0, nOffres: 4, couleurs: "Argent, Gris sideral, Noir", stockages: "64", stockDispo: 8 },
    { brand: "APPLE", modele: "IPHONE 8", nVentes: 1, source: "DIPLI", gradeTva: "Grade C | Tva sur marge", prixHt: 94.0, nOffres: 3, couleurs: "Argent, Gris sideral", stockages: "64, 256", stockDispo: 7 },
    { brand: "APPLE", modele: "IPHONE 8", nVentes: 1, source: "DIPLI", gradeTva: "Grade B | Tva sur marge", prixHt: 99.0, nOffres: 3, couleurs: "Argent, Gris sideral, Or", stockages: "64", stockDispo: 8 },
    { brand: "APPLE", modele: "IPHONE 8", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 50.0, nOffres: 5, couleurs: "Gold, Grey, Silver", stockages: "64, 256", stockDispo: 8 },
    { brand: "APPLE", modele: "IPHONE 8", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 53.0, nOffres: 3, couleurs: "Grey, Red", stockages: "64", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 8", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 55.0, nOffres: 6, couleurs: "Grey, Silver", stockages: "64, 256", stockDispo: 17 },
    { brand: "APPLE", modele: "IPHONE 8", nVentes: 1, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 57.0, nOffres: 8, couleurs: "Gold, Grey, Silver", stockages: "64, 256", stockDispo: 23 },
    { brand: "APPLE", modele: "IPHONE 8", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 58.0, nOffres: 2, couleurs: "Grey", stockages: "64", stockDispo: 5 },
    { brand: "APPLE", modele: "IPHONE 8", nVentes: 1, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 63.0, nOffres: 7, couleurs: "Gold, Grey, Silver", stockages: "64, 256", stockDispo: 12 },
    { brand: "APPLE", modele: "IPHONE 8", nVentes: 1, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 85.0, nOffres: 3, couleurs: "Gold, Grey, Silver", stockages: "64", stockDispo: 8 },
    { brand: "APPLE", modele: "IPHONE 8", nVentes: 1, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 98.0, nOffres: 2, couleurs: "Gold, Grey", stockages: "64", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE 8", nVentes: 1, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", prixHt: 131.0, nOffres: 1, couleurs: "Silver", stockages: "64", stockDispo: 1 },
    { brand: "SAMSUNG", modele: "GALAXY S22", nVentes: 1, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 179.0, nOffres: 2, couleurs: "Black, Green", stockages: "128", stockDispo: 296 },
    { brand: "SAMSUNG", modele: "GALAXY S22", nVentes: 1, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 229.0, nOffres: 4, couleurs: "Black, Green, Purple", stockages: "128, 256", stockDispo: 419 },
    { brand: "HUAWEI", modele: "P20", nVentes: 1, source: "FOXWAY", gradeTva: "Grade BC | Marge (VM)", prixHt: 50.0, nOffres: 1, couleurs: "Twilight", stockages: "64", stockDispo: 1 },
    { brand: "SAMSUNG", modele: "GALAXY S9", nVentes: 1, source: "DIPLI", gradeTva: "Grade C | Tva classique", prixHt: 87.0, nOffres: 1, couleurs: "Noir", stockages: "64", stockDispo: 1 },
    { brand: "SAMSUNG", modele: "GALAXY S9", nVentes: 1, source: "DIPLI", gradeTva: "Grade B | Tva classique", prixHt: 101.0, nOffres: 1, couleurs: "Noir", stockages: "64", stockDispo: 1 },
    { brand: "HONOR", modele: "200", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 150.0, nOffres: 1, couleurs: "Black", stockages: "512", stockDispo: 1 },
    { brand: "HUAWEI", modele: "P40 PRO", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 96.0, nOffres: 1, couleurs: "Black", stockages: "256", stockDispo: 1 },
    { brand: "GOOGLE", modele: "PIXEL 7 PRO", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 159.0, nOffres: 2, couleurs: "Black, Grey", stockages: "128", stockDispo: 2 },
    { brand: "GOOGLE", modele: "PIXEL 7 PRO", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 186.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 1 },
    { brand: "GOOGLE", modele: "PIXEL 7 PRO", nVentes: 1, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 218.0, nOffres: 1, couleurs: "Black", stockages: "128", stockDispo: 1 },
    { brand: "GOOGLE", modele: "PIXEL 7 PRO", nVentes: 1, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 262.0, nOffres: 1, couleurs: "White", stockages: "128", stockDispo: 1 },
    { brand: "XIAOMI", modele: "REDMI 13", nVentes: 1, source: "FOXWAY", gradeTva: "Grade AB | Marge (VM)", prixHt: 88.0, nOffres: 2, couleurs: "Blue", stockages: "128, 256", stockDispo: 2 },
    { brand: "HONOR", modele: "90 LITE", nVentes: 1, source: "DIPLI", gradeTva: "Grade C | Tva classique", prixHt: 109.0, nOffres: 2, couleurs: "Argent, Noir", stockages: "256", stockDispo: 3 },
    { brand: "HONOR", modele: "90 LITE", nVentes: 1, source: "FOXWAY", gradeTva: "Grade BC | Classique (non marge)", prixHt: 85.0, nOffres: 2, couleurs: "Black, Silver", stockages: "256", stockDispo: 3 },
    { brand: "HONOR", modele: "90 LITE", nVentes: 1, source: "FOXWAY", gradeTva: "Grade AB | Classique (non marge)", prixHt: 105.0, nOffres: 1, couleurs: "Black", stockages: "256", stockDispo: 1 },
    { brand: "HONOR", modele: "90 LITE", nVentes: 1, source: "FOXWAY", gradeTva: "Grade AB | Marge (VM)", prixHt: 115.0, nOffres: 1, couleurs: "Black", stockages: "256", stockDispo: 2 },
    { brand: "XIAOMI", modele: "REDMI A5", nVentes: 1, source: "DIPLI", gradeTva: "Neuf | Tva sur marge", prixHt: 87.0, nOffres: 1, couleurs: "Noir", stockages: "64", stockDispo: 10 },
    { brand: "XIAOMI", modele: "REDMI NOTE 14 PRO", nVentes: 1, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 125.0, nOffres: 2, couleurs: "Black", stockages: "256", stockDispo: 2 },
    { brand: "XIAOMI", modele: "REDMI NOTE 14 PRO", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 153.0, nOffres: 1, couleurs: "Green", stockages: "256", stockDispo: 1 },
    { brand: "XIAOMI", modele: "REDMI NOTE 14 PRO", nVentes: 1, source: "RECOMMERCE", gradeTva: "Grade B | Classique (non marge)", prixHt: 234.0, nOffres: 1, couleurs: "Black", stockages: "256", stockDispo: 55 },
    { brand: "XIAOMI", modele: "REDMI NOTE 14 PRO", nVentes: 1, source: "RECOMMERCE", gradeTva: "Grade B | Marge (VM)", prixHt: 262.08, nOffres: 1, couleurs: "Black", stockages: "256", stockDispo: 55 },
    { brand: "APPLE", modele: "IPHONE 13 MINI", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 164.0, nOffres: 1, couleurs: "Blue", stockages: "128", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 13 MINI", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 165.0, nOffres: 10, couleurs: "Black, Blue, Green, Red, White", stockages: "128, 256", stockDispo: 22 },
    { brand: "APPLE", modele: "IPHONE 13 MINI", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 170.0, nOffres: 3, couleurs: "Black, Red, White", stockages: "128", stockDispo: 4 },
    { brand: "APPLE", modele: "IPHONE 13 MINI", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 180.0, nOffres: 6, couleurs: "Black, Blue, White", stockages: "128", stockDispo: 8 },
    { brand: "APPLE", modele: "IPHONE 13 MINI", nVentes: 1, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 188.0, nOffres: 11, couleurs: "Black, Blue, Green, Pink, Red, White", stockages: "128, 256", stockDispo: 45 },
    { brand: "APPLE", modele: "IPHONE 13 MINI", nVentes: 1, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 240.0, nOffres: 4, couleurs: "Green, Pink, Red, White", stockages: "128, 256", stockDispo: 20 },
    { brand: "APPLE", modele: "IPHONE 13 MINI", nVentes: 1, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 248.0, nOffres: 6, couleurs: "Black, Pink, Red, White", stockages: "128, 256, 512", stockDispo: 20 },
    { brand: "APPLE", modele: "IPHONE 13 MINI", nVentes: 1, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 274.0, nOffres: 4, couleurs: "Pink", stockages: "128, 256", stockDispo: 10 },
    { brand: "APPLE", modele: "IPHONE 13 MINI", nVentes: 1, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 277.0, nOffres: 4, couleurs: "Pink, White", stockages: "128, 256", stockDispo: 10 },
    { brand: "APPLE", modele: "IPHONE 13 MINI", nVentes: 1, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", prixHt: 302.0, nOffres: 2, couleurs: "Pink, Red", stockages: "128", stockDispo: 3 },
    { brand: "OPPO", modele: "FIND X3 NEO", nVentes: 1, source: "FOXWAY", gradeTva: "Grade AB | Marge (VM)", prixHt: 142.0, nOffres: 2, couleurs: "Black, Silver", stockages: "256", stockDispo: 2 },
    { brand: "XIAOMI", modele: "15", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 362.0, nOffres: 2, couleurs: "Black, Green", stockages: "256, 512", stockDispo: 3 },
    { brand: "XIAOMI", modele: "15", nVentes: 1, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", prixHt: 424.0, nOffres: 3, couleurs: "Black, Green", stockages: "256, 512", stockDispo: 3 },
    { brand: "XIAOMI", modele: "15", nVentes: 1, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", prixHt: 433.0, nOffres: 2, couleurs: "Black", stockages: "256, 512", stockDispo: 12 },
    { brand: "XIAOMI", modele: "15", nVentes: 1, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 448.0, nOffres: 3, couleurs: "Black, Green, White", stockages: "512", stockDispo: 8 },
    { brand: "XIAOMI", modele: "15", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 458.0, nOffres: 1, couleurs: "Black", stockages: "512", stockDispo: 1 },
    { brand: "XIAOMI", modele: "15", nVentes: 1, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 460.0, nOffres: 1, couleurs: "Black", stockages: "512", stockDispo: 1 },
    { brand: "XIAOMI", modele: "15", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 480.0, nOffres: 2, couleurs: "Black, Green", stockages: "512", stockDispo: 2 },
    { brand: "XIAOMI", modele: "15", nVentes: 1, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", prixHt: 491.0, nOffres: 2, couleurs: "Black", stockages: "256, 512", stockDispo: 3 },
    { brand: "XIAOMI", modele: "REDMI NOTE 13", nVentes: 1, source: "DIPLI", gradeTva: "Grade C | Tva sur marge", prixHt: 100.0, nOffres: 1, couleurs: "Bleu", stockages: "128", stockDispo: 1 },
    { brand: "XIAOMI", modele: "REDMI NOTE 13", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 77.0, nOffres: 1, couleurs: "Blue", stockages: "128", stockDispo: 1 },
    { brand: "XIAOMI", modele: "REDMI NOTE 13", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 95.0, nOffres: 1, couleurs: "Green", stockages: "256", stockDispo: 1 },
    { brand: "XIAOMI", modele: "REDMI NOTE 13", nVentes: 1, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 99.0, nOffres: 1, couleurs: "Blue", stockages: "128", stockDispo: 1 },
    { brand: "XIAOMI", modele: "REDMI NOTE 13", nVentes: 1, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 100.0, nOffres: 1, couleurs: "Black", stockages: "256", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 11 PRO MAX", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C | Classique (non marge)", prixHt: 125.0, nOffres: 3, couleurs: "Gold, Grey", stockages: "64, 256", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 11 PRO MAX", nVentes: 1, source: "FOXWAY", gradeTva: "Grade B | Classique (non marge)", prixHt: 145.0, nOffres: 6, couleurs: "Gold, Green, Grey", stockages: "64, 256", stockDispo: 7 },
    { brand: "APPLE", modele: "IPHONE 11 PRO MAX", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C+ | Marge (VM)", prixHt: 148.0, nOffres: 2, couleurs: "Green, Grey", stockages: "64, 256", stockDispo: 2 },
    { brand: "APPLE", modele: "IPHONE 11 PRO MAX", nVentes: 1, source: "FOXWAY", gradeTva: "Grade B | Marge (VM)", prixHt: 159.0, nOffres: 3, couleurs: "Green", stockages: "64, 256", stockDispo: 3 },
    { brand: "APPLE", modele: "IPHONE 11 PRO MAX", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C+ | Classique (non marge)", prixHt: 190.0, nOffres: 1, couleurs: "Green", stockages: "256", stockDispo: 1 },
    { brand: "APPLE", modele: "IPHONE 11 PRO MAX", nVentes: 1, source: "FOXWAY", gradeTva: "Swap | Classique (non marge)", prixHt: 231.0, nOffres: 6, couleurs: "Gold, Green, Grey", stockages: "64, 256", stockDispo: 16 },
    { brand: "HONOR", modele: "200 PRO", nVentes: 1, source: "FOXWAY", gradeTva: "Grade C | Marge (VM)", prixHt: 229.0, nOffres: 1, couleurs: "White", stockages: "512", stockDispo: 1 },
];
// FOURNISSEURS_STOCK_COMPLET : catalogue d'un seul fournisseur à la fois, ajouté 09/07 à la demande du
// manager ("intéressant d'avoir une catégorie ou tu peux cliquer pour voir les stocks de un seul fournisseur
// avec les grades aussi"). CIBLÉ le 10/07 (demande manager "je veux pas tout le catalogue fournisseur, je
// veux que tu cibles ce qui nous intéresse") : ne contient plus TOUT le catalogue brut du fournisseur, mais
// UNIQUEMENT les modèles qu'EasyCash a déjà vendus au moins une fois (rapprochement marque+modèle contre
// notre propre historique de 137 modèles vendus, cf. rotation.json) — les téléphones que ce fournisseur vend
// mais qu'EasyCash n'a jamais proposés (autres gammes, autres marques jamais stockées, etc.) sont exclus de
// cette vue. 1370 lignes ciblées (Dipli 115, Foxway 1035, Recommerce 220) sur les 4212 lignes du catalogue
// brut complet (qui en comptait lui-même 5064 offres avant agrégation par grade/couleur/stockage). Une ligne
// par combinaison marque × modèle × grade × régime TVA × couleur × stockage (prix HT minimum et stock total
// cumulés si plusieurs lots identiques). Clés volontairement abrégées (s/b/m/st/c/g/p/q) pour limiter la
// taille du fichier vu le volume ; s = 1ère lettre du fournisseur (D/F/R, cf. FOURN_STOCK_SOURCE_MAP).
const FOURN_STOCK_SOURCE_MAP = { D: "DIPLI", F: "FOXWAY", R: "RECOMMERCE" };
const FOURNISSEURS_STOCK_COMPLET = [
    { s: "R", b: "APPLE", m: "IPHONE 11", st: 64, c: "Black", g: "Grade B | Classique (non marge)", p: 149.0, q: 159 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 128, c: "Black", g: "Grade A | Classique (non marge)", p: 163.0, q: 116 },
    { s: "R", b: "APPLE", m: "IPHONE 11", st: 64, c: "White", g: "Grade A | Classique (non marge)", p: 169.0, q: 68 },
    { s: "R", b: "APPLE", m: "IPHONE 11", st: 64, c: "Black", g: "Grade B | Marge (VM)", p: 171.36, q: 63 },
    { s: "R", b: "APPLE", m: "IPHONE 11", st: 64, c: "Black", g: "Grade A | Classique (non marge)", p: 169.0, q: 43 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 155.0, q: 31 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 128, c: "Black", g: "Grade A+ | Classique (non marge)", p: 205.0, q: 20 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "Black", g: "Grade C | Classique (non marge)", p: 95.0, q: 18 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "Black", g: "Grade B | Classique (non marge)", p: 105.0, q: 7 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "Black", g: "Grade A | Classique (non marge)", p: 160.0, q: 7 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "Black", g: "Grade C+ | Classique (non marge)", p: 100.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "White", g: "Grade B | Marge (VM)", p: 115.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 128, c: "Black", g: "Grade C+ | Marge (VM)", p: 115.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 155.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "Black", g: "Grade C | Marge (VM)", p: 104.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 128, c: "Black", g: "Grade C+ | Classique (non marge)", p: 105.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "Black", g: "Grade C+ | Marge (VM)", p: 109.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "Purple", g: "Grade A | Classique (non marge)", p: 160.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "Black", g: "Grade A+ | Classique (non marge)", p: 191.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 128, c: "Black", g: "Grade C | Marge (VM)", p: 109.0, q: 2 },
    { s: "D", b: "APPLE", m: "IPHONE 11", st: 128, c: "Mixte", g: "Grade C | Tva sur marge", p: 88.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "Red", g: "Grade C | Classique (non marge)", p: 95.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "White", g: "Grade C | Marge (VM)", p: 104.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "Yellow", g: "Grade C | Marge (VM)", p: 104.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "Red", g: "Grade C | Marge (VM)", p: 104.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "White", g: "Grade C | Classique (non marge)", p: 110.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "Purple", g: "Grade C | Marge (VM)", p: 120.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "Black", g: "Grade B | Marge (VM)", p: 127.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "Purple", g: "Grade C+ | Marge (VM)", p: 131.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "Green", g: "Grade A | Classique (non marge)", p: 146.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "Purple", g: "Grade A | Marge (VM)", p: 175.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "Red", g: "Grade A+ | Classique (non marge)", p: 205.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 64, c: "White", g: "Grade A+ | Classique (non marge)", p: 205.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 128, c: "Black", g: "Grade C | Classique (non marge)", p: 100.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 128, c: "Purple", g: "Grade C | Marge (VM)", p: 109.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 128, c: "Red", g: "Grade C | Marge (VM)", p: 109.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 128, c: "Yellow", g: "Grade C | Marge (VM)", p: 109.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 128, c: "White", g: "Grade C | Marge (VM)", p: 109.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 128, c: "White", g: "Grade B | Marge (VM)", p: 120.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 128, c: "Red", g: "Grade B | Marge (VM)", p: 143.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 128, c: "Red", g: "Grade A | Classique (non marge)", p: 163.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11", st: 128, c: "Purple", g: "Grade A | Classique (non marge)", p: 195.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO", st: 64, c: "Gold", g: "Swap | Classique (non marge)", p: 224.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO", st: 256, c: "Green", g: "Grade B | Classique (non marge)", p: 150.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO", st: 256, c: "Gold", g: "Grade B | Classique (non marge)", p: 190.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO", st: 256, c: "Grey", g: "Grade B | Classique (non marge)", p: 190.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO", st: 64, c: "Grey", g: "Grade C | Marge (VM)", p: 109.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO", st: 64, c: "Green", g: "Grade B | Classique (non marge)", p: 115.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO", st: 64, c: "Green", g: "Grade A | Classique (non marge)", p: 120.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO", st: 64, c: "Green", g: "Grade C+ | Marge (VM)", p: 120.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO", st: 64, c: "Grey", g: "Grade B | Marge (VM)", p: 126.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO", st: 64, c: "Silver", g: "Grade B | Classique (non marge)", p: 150.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO", st: 64, c: "Green", g: "Grade A+ | Classique (non marge)", p: 205.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO", st: 256, c: "Grey", g: "Grade C | Classique (non marge)", p: 120.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO", st: 256, c: "Green", g: "Grade C | Marge (VM)", p: 131.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO", st: 256, c: "Gold", g: "Grade A | Classique (non marge)", p: 165.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO", st: 256, c: "Grey", g: "Grade B | Marge (VM)", p: 208.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO", st: 256, c: "Green", g: "Grade B | Marge (VM)", p: 208.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO", st: 512, c: "Green", g: "Grade C+ | Classique (non marge)", p: 155.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO", st: 512, c: "Grey", g: "Grade B | Marge (VM)", p: 235.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO", st: 512, c: "Gold", g: "Swap | Classique (non marge)", p: 325.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO MAX", st: 64, c: "Grey", g: "Swap | Classique (non marge)", p: 241.0, q: 6 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO MAX", st: 256, c: "Grey", g: "Swap | Classique (non marge)", p: 307.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO MAX", st: 64, c: "Green", g: "Grade B | Classique (non marge)", p: 145.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO MAX", st: 64, c: "Gold", g: "Swap | Classique (non marge)", p: 231.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO MAX", st: 64, c: "Grey", g: "Grade B | Classique (non marge)", p: 146.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO MAX", st: 64, c: "Green", g: "Grade B | Marge (VM)", p: 159.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO MAX", st: 64, c: "Green", g: "Swap | Classique (non marge)", p: 241.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO MAX", st: 64, c: "Grey", g: "Grade C | Classique (non marge)", p: 125.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO MAX", st: 64, c: "Grey", g: "Grade C+ | Marge (VM)", p: 148.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO MAX", st: 64, c: "Gold", g: "Grade B | Classique (non marge)", p: 175.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO MAX", st: 256, c: "Grey", g: "Grade C | Classique (non marge)", p: 145.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO MAX", st: 256, c: "Gold", g: "Grade C | Classique (non marge)", p: 145.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO MAX", st: 256, c: "Green", g: "Grade C+ | Marge (VM)", p: 169.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO MAX", st: 256, c: "Green", g: "Grade C+ | Classique (non marge)", p: 190.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO MAX", st: 256, c: "Grey", g: "Grade B | Classique (non marge)", p: 196.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO MAX", st: 256, c: "Green", g: "Grade B | Marge (VM)", p: 229.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 11 PRO MAX", st: 256, c: "Green", g: "Swap | Classique (non marge)", p: 307.0, q: 1 },
    { s: "R", b: "APPLE", m: "IPHONE 12", st: 64, c: "Black", g: "Grade A | Classique (non marge)", p: 209.0, q: 177 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 162.0, q: 140 },
    { s: "R", b: "APPLE", m: "IPHONE 12", st: 128, c: "Black", g: "Grade A | Classique (non marge)", p: 249.0, q: 116 },
    { s: "R", b: "APPLE", m: "IPHONE 12", st: 64, c: "Black", g: "Grade B | Classique (non marge)", p: 189.0, q: 99 },
    { s: "R", b: "APPLE", m: "IPHONE 12", st: 64, c: "Blue", g: "Grade A | Classique (non marge)", p: 209.0, q: 85 },
    { s: "R", b: "APPLE", m: "IPHONE 12", st: 64, c: "Black", g: "Grade A | Marge (VM)", p: 219.0, q: 74 },
    { s: "R", b: "APPLE", m: "IPHONE 12", st: 64, c: "Blue", g: "Grade B | Classique (non marge)", p: 189.0, q: 66 },
    { s: "R", b: "APPLE", m: "IPHONE 12", st: 128, c: "Black", g: "Grade A | Marge (VM)", p: 249.0, q: 54 },
    { s: "R", b: "APPLE", m: "IPHONE 12", st: 64, c: "Blue", g: "Grade A | Marge (VM)", p: 219.0, q: 53 },
    { s: "R", b: "APPLE", m: "IPHONE 12", st: 64, c: "White", g: "Grade A | Classique (non marge)", p: 209.0, q: 44 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Black", g: "Grade B | Marge (VM)", p: 186.0, q: 41 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "White", g: "Grade B | Classique (non marge)", p: 156.0, q: 39 },
    { s: "R", b: "APPLE", m: "IPHONE 12", st: 64, c: "White", g: "Grade A | Marge (VM)", p: 219.0, q: 35 },
    { s: "R", b: "APPLE", m: "IPHONE 12", st: 128, c: "Blue", g: "Grade B | Classique (non marge)", p: 229.0, q: 35 },
    { s: "R", b: "APPLE", m: "IPHONE 12", st: 64, c: "Purple", g: "Grade A | Classique (non marge)", p: 209.0, q: 34 },
    { s: "R", b: "APPLE", m: "IPHONE 12", st: 64, c: "Red", g: "Grade A | Classique (non marge)", p: 209.0, q: 33 },
    { s: "R", b: "APPLE", m: "IPHONE 12", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 229.0, q: 32 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Red", g: "Grade B | Marge (VM)", p: 159.0, q: 29 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Black", g: "Grade B | Classique (non marge)", p: 156.0, q: 27 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Purple", g: "Grade B | Marge (VM)", p: 172.0, q: 24 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Black", g: "Grade C+ | Classique (non marge)", p: 150.0, q: 22 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Black", g: "Grade A | Classique (non marge)", p: 195.0, q: 17 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Black", g: "Grade C+ | Marge (VM)", p: 164.0, q: 16 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "White", g: "Grade B | Marge (VM)", p: 159.0, q: 14 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 120.0, q: 13 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Blue", g: "Grade B | Marge (VM)", p: 159.0, q: 13 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Black", g: "Grade C | Classique (non marge)", p: 105.0, q: 11 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "White", g: "Grade A | Classique (non marge)", p: 195.0, q: 10 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Green", g: "Grade A | Classique (non marge)", p: 166.0, q: 7 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Blue", g: "Grade B | Classique (non marge)", p: 170.0, q: 6 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Green", g: "Grade B | Classique (non marge)", p: 170.0, q: 6 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Purple", g: "Grade B | Classique (non marge)", p: 170.0, q: 6 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Red", g: "Grade A | Classique (non marge)", p: 163.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Black", g: "Grade A+ | Classique (non marge)", p: 201.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 128, c: "Red", g: "Grade B | Marge (VM)", p: 208.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Red", g: "Grade B | Classique (non marge)", p: 170.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 128, c: "White", g: "Grade B | Classique (non marge)", p: 190.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Blue", g: "Grade C+ | Marge (VM)", p: 164.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 128, c: "White", g: "Grade B | Marge (VM)", p: 208.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 256, c: "Black", g: "Grade C | Classique (non marge)", p: 145.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "White", g: "Grade C | Classique (non marge)", p: 105.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Blue", g: "Grade C | Marge (VM)", p: 115.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Blue", g: "Grade C | Classique (non marge)", p: 130.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "White", g: "Grade C+ | Classique (non marge)", p: 150.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Green", g: "Grade C+ | Marge (VM)", p: 164.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Red", g: "Grade C+ | Marge (VM)", p: 164.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Purple", g: "Grade A | Classique (non marge)", p: 195.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Green", g: "Grade A | Marge (VM)", p: 197.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 128, c: "Green", g: "Grade B | Classique (non marge)", p: 190.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 256, c: "Green", g: "Grade C | Classique (non marge)", p: 145.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 256, c: "Red", g: "Grade C+ | Classique (non marge)", p: 185.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 256, c: "Purple", g: "Grade B | Classique (non marge)", p: 201.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Black", g: "Grade C | Marge (VM)", p: 115.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "White", g: "Grade C | Marge (VM)", p: 115.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Purple", g: "Grade C+ | Classique (non marge)", p: 125.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Green", g: "Grade B | Marge (VM)", p: 159.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "White", g: "Grade C+ | Marge (VM)", p: 164.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Purple", g: "Grade A+ | Classique (non marge)", p: 197.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "White", g: "Grade A | Marge (VM)", p: 213.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 64, c: "Green", g: "Grade A+ | Classique (non marge)", p: 230.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 128, c: "Red", g: "Grade C | Marge (VM)", p: 108.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 128, c: "Black", g: "Grade C | Marge (VM)", p: 126.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 128, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 130.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 128, c: "Black", g: "Grade C | Classique (non marge)", p: 140.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 128, c: "Blue", g: "Grade C | Marge (VM)", p: 153.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 128, c: "Blue", g: "Grade B | Classique (non marge)", p: 190.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 128, c: "Purple", g: "Grade B | Classique (non marge)", p: 190.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 128, c: "Black", g: "Grade A | Classique (non marge)", p: 205.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 128, c: "Green", g: "Grade B | Marge (VM)", p: 208.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 128, c: "Blue", g: "Grade B | Marge (VM)", p: 208.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 128, c: "Green", g: "Grade A+ | Classique (non marge)", p: 233.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 256, c: "Purple", g: "Grade C+ | Classique (non marge)", p: 165.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 256, c: "Green", g: "Grade C+ | Classique (non marge)", p: 185.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 256, c: "Blue", g: "Grade B | Classique (non marge)", p: 195.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 256, c: "Red", g: "Grade B | Marge (VM)", p: 201.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 215.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12", st: 256, c: "Green", g: "Grade B | Classique (non marge)", p: 215.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "Black", g: "Grade A+ | Classique (non marge)", p: 146.0, q: 19 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "White", g: "Grade C | Marge (VM)", p: 109.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "White", g: "Grade A+ | Classique (non marge)", p: 146.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "Blue", g: "Grade C | Classique (non marge)", p: 120.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "Blue", g: "Grade B | Classique (non marge)", p: 140.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 128, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 120.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 128, c: "Black", g: "Grade C+ | Classique (non marge)", p: 140.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "Black", g: "Grade C | Classique (non marge)", p: 120.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 130.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "Red", g: "Grade A | Classique (non marge)", p: 155.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 128, c: "Red", g: "Grade B | Classique (non marge)", p: 130.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 128, c: "White", g: "Grade C+ | Classique (non marge)", p: 140.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "Red", g: "Grade C | Classique (non marge)", p: 100.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "Blue", g: "Grade C | Marge (VM)", p: 109.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "Black", g: "Grade B | Marge (VM)", p: 128.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "Black", g: "Grade C | Marge (VM)", p: 131.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "Green", g: "Grade B | Classique (non marge)", p: 140.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "White", g: "Grade B | Classique (non marge)", p: 140.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "Purple", g: "Grade B | Classique (non marge)", p: 140.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "Red", g: "Grade B | Classique (non marge)", p: 140.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "Black", g: "Grade A | Classique (non marge)", p: 141.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "Blue", g: "Grade C+ | Marge (VM)", p: 142.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "Purple", g: "Grade C+ | Marge (VM)", p: 142.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "Red", g: "Grade B | Marge (VM)", p: 153.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "Green", g: "Grade A | Classique (non marge)", p: 155.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "White", g: "Grade A | Classique (non marge)", p: 155.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "Blue", g: "Grade A | Classique (non marge)", p: 155.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 64, c: "Red", g: "Grade A+ | Classique (non marge)", p: 175.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 128, c: "Black", g: "Grade C | Classique (non marge)", p: 130.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 128, c: "White", g: "Grade B | Marge (VM)", p: 142.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 150.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 128, c: "Green", g: "Grade B | Marge (VM)", p: 164.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 128, c: "Red", g: "Grade A+ | Classique (non marge)", p: 184.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 256, c: "Green", g: "Grade C | Classique (non marge)", p: 130.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 MINI", st: 256, c: "Green", g: "Grade A | Marge (VM)", p: 246.0, q: 1 },
    { s: "R", b: "APPLE", m: "IPHONE 12 PRO", st: 128, c: "Blue", g: "Grade B | Classique (non marge)", p: 289.0, q: 42 },
    { s: "R", b: "APPLE", m: "IPHONE 12 PRO", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 289.0, q: 39 },
    { s: "F", b: "APPLE", m: "IPHONE 12 PRO", st: 128, c: "Graphite", g: "Grade C | Marge (VM)", p: 159.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 12 PRO", st: 128, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 180.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 12 PRO", st: 128, c: "Blue", g: "Grade B | Classique (non marge)", p: 175.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 PRO", st: 128, c: "Graphite", g: "Grade C+ | Classique (non marge)", p: 180.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 PRO", st: 128, c: "Silver", g: "Grade B | Classique (non marge)", p: 205.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 PRO", st: 256, c: "Silver", g: "Grade C | Marge (VM)", p: 164.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 PRO", st: 256, c: "Gold", g: "Grade C | Marge (VM)", p: 164.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 PRO", st: 256, c: "Graphite", g: "Grade C | Classique (non marge)", p: 175.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 PRO", st: 256, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 190.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 12 PRO", st: 512, c: "Blue", g: "Grade C | Classique (non marge)", p: 160.0, q: 1 },
    { s: "R", b: "APPLE", m: "IPHONE 12 PRO MAX", st: 128, c: "Blue", g: "Grade B | Classique (non marge)", p: 319.0, q: 172 },
    { s: "R", b: "APPLE", m: "IPHONE 12 PRO MAX", st: 128, c: "Blue", g: "Grade B | Marge (VM)", p: 332.64, q: 139 },
    { s: "F", b: "APPLE", m: "IPHONE 12 PRO MAX", st: 128, c: "Blue", g: "Grade C | Marge (VM)", p: 186.0, q: 1 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 249.0, q: 1483 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 128, c: "Black", g: "Grade A | Classique (non marge)", p: 279.0, q: 1200 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 279.0, q: 1049 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "White", g: "Grade B | Marge (VM)", p: 235.0, q: 775 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 128, c: "Blue", g: "Grade B | Classique (non marge)", p: 249.0, q: 655 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 230.0, q: 650 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 128, c: "Blue", g: "Grade B | Marge (VM)", p: 279.0, q: 559 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Pink", g: "Grade B | Marge (VM)", p: 240.0, q: 514 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Red", g: "Grade B | Marge (VM)", p: 240.0, q: 334 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Pink", g: "Grade B | Classique (non marge)", p: 230.0, q: 310 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "White", g: "Grade B | Classique (non marge)", p: 215.0, q: 298 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 128, c: "Green", g: "Grade B | Classique (non marge)", p: 249.0, q: 294 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 128, c: "Green", g: "Grade B | Marge (VM)", p: 279.0, q: 230 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Red", g: "Grade B | Classique (non marge)", p: 230.0, q: 215 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Blue", g: "Grade B | Marge (VM)", p: 240.0, q: 213 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 128, c: "Pink", g: "Grade A | Classique (non marge)", p: 299.0, q: 186 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Green", g: "Grade B | Marge (VM)", p: 240.0, q: 170 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 128, c: "Pink", g: "Grade B | Classique (non marge)", p: 249.0, q: 168 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 128, c: "Pink", g: "Grade A | Marge (VM)", p: 339.0, q: 167 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Blue", g: "Grade B | Classique (non marge)", p: 230.0, q: 157 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Black", g: "Grade C+ | Classique (non marge)", p: 225.0, q: 156 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Pink", g: "Grade A | Marge (VM)", p: 295.0, q: 142 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Green", g: "Grade B | Classique (non marge)", p: 230.0, q: 133 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 128, c: "Pink", g: "Grade B | Marge (VM)", p: 279.0, q: 132 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 128, c: "White", g: "Grade B | Classique (non marge)", p: 249.0, q: 129 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 128, c: "Blue", g: "Grade A | Classique (non marge)", p: 299.0, q: 113 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 235.0, q: 105 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 128, c: "Blue", g: "Grade A | Marge (VM)", p: 339.0, q: 105 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 128, c: "Red", g: "Grade B | Classique (non marge)", p: 249.0, q: 98 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Black", g: "Grade C | Classique (non marge)", p: 185.0, q: 90 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Black", g: "Grade C+ | Marge (VM)", p: 213.0, q: 81 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "White", g: "Grade A | Marge (VM)", p: 295.0, q: 80 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 128, c: "Red", g: "Grade B | Marge (VM)", p: 279.0, q: 70 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 128, c: "Black", g: "Grade A | Marge (VM)", p: 339.0, q: 66 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 252.0, q: 58 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 128, c: "White", g: "Grade A | Classique (non marge)", p: 299.0, q: 57 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 128, c: "White", g: "Grade B | Marge (VM)", p: 279.0, q: 55 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "White", g: "Grade A | Classique (non marge)", p: 264.0, q: 52 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 128, c: "White", g: "Grade A | Marge (VM)", p: 339.0, q: 52 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Black", g: "Grade A | Classique (non marge)", p: 305.0, q: 50 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 279.0, q: 50 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 256, c: "Blue", g: "Grade B | Classique (non marge)", p: 279.0, q: 47 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Pink", g: "Grade A | Classique (non marge)", p: 267.0, q: 46 },
    { s: "R", b: "APPLE", m: "IPHONE 13", st: 256, c: "Blue", g: "Grade B | Marge (VM)", p: 349.0, q: 37 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Black", g: "Grade C | Classique (non marge)", p: 215.0, q: 24 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Green", g: "Grade C+ | Marge (VM)", p: 213.0, q: 16 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "White", g: "Grade A+ | Marge (VM)", p: 321.0, q: 16 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Pink", g: "Grade B | Classique (non marge)", p: 270.0, q: 15 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Pink", g: "Grade A+ | Marge (VM)", p: 324.0, q: 14 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Blue", g: "Grade C+ | Marge (VM)", p: 235.0, q: 9 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Red", g: "Grade B | Classique (non marge)", p: 252.0, q: 9 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 225.0, q: 8 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Black", g: "Grade A+ | Classique (non marge)", p: 300.0, q: 7 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Red", g: "Grade A | Classique (non marge)", p: 263.0, q: 6 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Black", g: "Grade C+ | Classique (non marge)", p: 235.0, q: 6 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "White", g: "Grade A | Marge (VM)", p: 351.0, q: 6 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Green", g: "Grade C | Classique (non marge)", p: 200.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Pink", g: "Grade A+ | Classique (non marge)", p: 297.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "White", g: "Grade A+ | Classique (non marge)", p: 304.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Black", g: "Grade A | Marge (VM)", p: 333.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Green", g: "Grade C+ | Classique (non marge)", p: 235.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Red", g: "Grade A | Marge (VM)", p: 295.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Black", g: "Grade A+ | Marge (VM)", p: 324.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Blue", g: "Grade C | Classique (non marge)", p: 163.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "White", g: "Grade C+ | Classique (non marge)", p: 235.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "White", g: "Grade A | Classique (non marge)", p: 321.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Pink", g: "Grade A | Classique (non marge)", p: 336.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Red", g: "Grade A | Marge (VM)", p: 343.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "White", g: "Grade A+ | Marge (VM)", p: 376.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "White", g: "Grade C | Classique (non marge)", p: 185.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Green", g: "Grade C+ | Classique (non marge)", p: 225.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Red", g: "Grade C+ | Classique (non marge)", p: 225.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Pink", g: "Grade C+ | Classique (non marge)", p: 225.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Red", g: "Grade C+ | Marge (VM)", p: 235.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "White", g: "Grade C+ | Marge (VM)", p: 235.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Pink", g: "Grade C+ | Marge (VM)", p: 235.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Green", g: "Grade A | Classique (non marge)", p: 267.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Blue", g: "Grade A | Marge (VM)", p: 295.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Green", g: "Grade A | Marge (VM)", p: 295.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Pink", g: "Grade C | Classique (non marge)", p: 188.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Red", g: "Grade C+ | Classique (non marge)", p: 235.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Black", g: "Grade B | Marge (VM)", p: 280.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "White", g: "Grade B | Marge (VM)", p: 280.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Blue", g: "Grade B | Marge (VM)", p: 280.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Pink", g: "Grade A+ | Classique (non marge)", p: 332.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "White", g: "Grade A+ | Classique (non marge)", p: 332.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Green", g: "Grade C | Marge (VM)", p: 202.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "White", g: "Grade C+ | Classique (non marge)", p: 225.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Red", g: "Grade A+ | Classique (non marge)", p: 294.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 128, c: "Black", g: "Swap | Classique (non marge)", p: 306.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Red", g: "Grade C | Classique (non marge)", p: 188.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Green", g: "Grade C | Classique (non marge)", p: 215.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 235.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Pink", g: "Grade C+ | Classique (non marge)", p: 235.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Black", g: "Grade C | Marge (VM)", p: 235.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Green", g: "Grade B | Classique (non marge)", p: 270.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Blue", g: "Grade B | Classique (non marge)", p: 270.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Red", g: "Grade B | Marge (VM)", p: 280.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Pink", g: "Grade B | Marge (VM)", p: 280.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Red", g: "Grade A | Classique (non marge)", p: 321.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Blue", g: "Grade A | Classique (non marge)", p: 360.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Green", g: "Grade A | Classique (non marge)", p: 360.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 256, c: "Red", g: "Grade A+ | Marge (VM)", p: 426.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 512, c: "Black", g: "Grade C+ | Classique (non marge)", p: 280.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 512, c: "Pink", g: "Grade C+ | Classique (non marge)", p: 280.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 512, c: "Red", g: "Grade B | Marge (VM)", p: 338.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13", st: 512, c: "Black", g: "Grade B | Marge (VM)", p: 338.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "Pink", g: "Grade B | Classique (non marge)", p: 205.0, q: 22 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "Green", g: "Grade B | Marge (VM)", p: 240.0, q: 13 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "Pink", g: "Grade A | Classique (non marge)", p: 248.0, q: 10 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "Black", g: "Grade C+ | Classique (non marge)", p: 165.0, q: 9 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 205.0, q: 8 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 256, c: "Pink", g: "Grade A+ | Classique (non marge)", p: 348.0, q: 8 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "White", g: "Grade A | Marge (VM)", p: 277.0, q: 7 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "Red", g: "Grade B | Classique (non marge)", p: 188.0, q: 6 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "Blue", g: "Grade B | Classique (non marge)", p: 220.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 256, c: "Pink", g: "Grade B | Classique (non marge)", p: 272.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "Black", g: "Grade C+ | Marge (VM)", p: 180.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "White", g: "Grade A | Classique (non marge)", p: 272.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 256, c: "Pink", g: "Grade A | Classique (non marge)", p: 322.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "White", g: "Grade B | Classique (non marge)", p: 192.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "Blue", g: "Grade C+ | Marge (VM)", p: 224.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 256, c: "Pink", g: "Grade B | Marge (VM)", p: 333.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "Black", g: "Grade C | Classique (non marge)", p: 170.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "Green", g: "Grade B | Classique (non marge)", p: 205.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "Red", g: "Grade C+ | Classique (non marge)", p: 205.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "White", g: "Grade B | Marge (VM)", p: 240.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "Pink", g: "Grade A+ | Classique (non marge)", p: 274.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "Pink", g: "Grade A | Marge (VM)", p: 277.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "Pink", g: "Grade A+ | Marge (VM)", p: 302.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 256, c: "Red", g: "Grade B | Marge (VM)", p: 333.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "Blue", g: "Grade C | Marge (VM)", p: 164.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "Red", g: "Grade C | Classique (non marge)", p: 170.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "White", g: "Grade C | Classique (non marge)", p: 170.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "Green", g: "Grade C+ | Classique (non marge)", p: 205.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "White", g: "Grade C+ | Classique (non marge)", p: 205.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 220.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "White", g: "Grade C+ | Marge (VM)", p: 224.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 128, c: "Red", g: "Grade A+ | Marge (VM)", p: 311.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 256, c: "White", g: "Grade C+ | Classique (non marge)", p: 250.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 256, c: "Red", g: "Grade B | Classique (non marge)", p: 305.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 256, c: "Black", g: "Grade A | Classique (non marge)", p: 350.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 256, c: "Pink", g: "Grade A | Marge (VM)", p: 382.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 MINI", st: 512, c: "Red", g: "Grade A | Classique (non marge)", p: 410.0, q: 1 },
    { s: "R", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Blue", g: "Grade B | Classique (non marge)", p: 339.0, q: 99 },
    { s: "R", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 339.0, q: 89 },
    { s: "R", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Blue", g: "Grade B | Marge (VM)", p: 379.0, q: 46 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Gold", g: "Grade B | Classique (non marge)", p: 315.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Silver", g: "Grade B | Classique (non marge)", p: 315.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Graphite", g: "Grade B | Classique (non marge)", p: 315.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Green", g: "Grade B | Marge (VM)", p: 344.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 512, c: "Graphite", g: "Grade C+ | Classique (non marge)", p: 330.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Gold", g: "Grade C | Classique (non marge)", p: 250.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Blue", g: "Grade B | Classique (non marge)", p: 294.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Green", g: "Grade B | Classique (non marge)", p: 315.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Silver", g: "Grade C+ | Marge (VM)", p: 322.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Graphite", g: "Grade C+ | Marge (VM)", p: 322.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Graphite", g: "Grade B | Marge (VM)", p: 344.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Blue", g: "Grade A | Classique (non marge)", p: 365.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Green", g: "Grade A | Classique (non marge)", p: 365.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Gold", g: "Grade A | Classique (non marge)", p: 365.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Graphite", g: "Grade A | Classique (non marge)", p: 365.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Blue", g: "Grade A | Marge (VM)", p: 398.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Graphite", g: "Grade A | Marge (VM)", p: 398.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Graphite", g: "Grade A+ | Classique (non marge)", p: 420.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 128, c: "Green", g: "Grade A+ | Marge (VM)", p: 458.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 256, c: "Blue", g: "Grade C | Classique (non marge)", p: 285.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 256, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 305.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 256, c: "Blue", g: "Grade B | Marge (VM)", p: 366.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 512, c: "Blue", g: "Grade C | Classique (non marge)", p: 300.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 512, c: "Blue", g: "Grade B | Classique (non marge)", p: 360.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO", st: 1024, c: "Blue", g: "Grade B | Classique (non marge)", p: 330.0, q: 1 },
    { s: "R", b: "APPLE", m: "IPHONE 13 PRO MAX", st: 128, c: "Black", g: "Grade A | Classique (non marge)", p: 399.0, q: 308 },
    { s: "R", b: "APPLE", m: "IPHONE 13 PRO MAX", st: 128, c: "Blue", g: "Grade B | Classique (non marge)", p: 379.0, q: 212 },
    { s: "R", b: "APPLE", m: "IPHONE 13 PRO MAX", st: null, c: "Black", g: "A+ | Classique (non marge)", p: 379.0, q: 150 },
    { s: "R", b: "APPLE", m: "IPHONE 13 PRO MAX", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 379.0, q: 128 },
    { s: "R", b: "APPLE", m: "IPHONE 13 PRO MAX", st: 128, c: "Blue", g: "Grade B | Marge (VM)", p: 429.0, q: 122 },
    { s: "R", b: "APPLE", m: "IPHONE 13 PRO MAX", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 429.0, q: 74 },
    { s: "R", b: "APPLE", m: "IPHONE 13 PRO MAX", st: 256, c: "Blue", g: "Grade B | Classique (non marge)", p: 429.0, q: 69 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO MAX", st: 128, c: "Blue", g: "Grade B | Marge (VM)", p: 377.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO MAX", st: 256, c: "Graphite", g: "Grade B | Marge (VM)", p: 409.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO MAX", st: 128, c: "Graphite", g: "Grade C+ | Classique (non marge)", p: 300.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO MAX", st: 256, c: "Gold", g: "Grade B | Marge (VM)", p: 409.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO MAX", st: 128, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 330.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO MAX", st: 128, c: "Green", g: "Grade C+ | Classique (non marge)", p: 330.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO MAX", st: 128, c: "Silver", g: "Grade B | Classique (non marge)", p: 345.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO MAX", st: 128, c: "Graphite", g: "Grade B | Classique (non marge)", p: 345.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO MAX", st: 256, c: "Graphite", g: "Grade C | Marge (VM)", p: 355.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO MAX", st: 1024, c: "Graphite", g: "Grade C+ | Classique (non marge)", p: 400.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 13 PRO MAX", st: 1024, c: "Silver", g: "Grade A+ | Classique (non marge)", p: 520.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 230.0, q: 1252 },
    { s: "R", b: "APPLE", m: "IPHONE 14", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 299.0, q: 700 },
    { s: "R", b: "APPLE", m: "IPHONE 14", st: 128, c: "Black", g: "Grade A | Classique (non marge)", p: 339.0, q: 600 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Black", g: "Grade C+ | Classique (non marge)", p: 240.0, q: 570 },
    { s: "R", b: "APPLE", m: "IPHONE 14", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 329.0, q: 370 },
    { s: "R", b: "APPLE", m: "IPHONE 14", st: 128, c: "Blue", g: "Grade B | Classique (non marge)", p: 299.0, q: 351 },
    { s: "R", b: "APPLE", m: "IPHONE 14", st: 128, c: "Purple", g: "Grade B | Classique (non marge)", p: 299.0, q: 346 },
    { s: "R", b: "APPLE", m: "IPHONE 14", st: null, c: "Black", g: "A+ | Classique (non marge)", p: 299.0, q: 300 },
    { s: "R", b: "APPLE", m: "IPHONE 14", st: 128, c: "Blue", g: "Grade B | Marge (VM)", p: 329.0, q: 297 },
    { s: "R", b: "APPLE", m: "IPHONE 14", st: 128, c: "Purple", g: "Grade B | Marge (VM)", p: 329.0, q: 254 },
    { s: "R", b: "APPLE", m: "IPHONE 14", st: 128, c: "Black", g: "Grade A | Marge (VM)", p: 379.0, q: 223 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Purple", g: "Grade B | Marge (VM)", p: 295.0, q: 172 },
    { s: "R", b: "APPLE", m: "IPHONE 14", st: 128, c: "Purple", g: "Grade A | Classique (non marge)", p: 349.0, q: 168 },
    { s: "R", b: "APPLE", m: "IPHONE 14", st: 128, c: "Purple", g: "Grade A | Marge (VM)", p: 379.0, q: 158 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Red", g: "Grade A | Classique (non marge)", p: 315.0, q: 153 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Blue", g: "Grade B | Marge (VM)", p: 295.0, q: 146 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Purple", g: "Grade B | Classique (non marge)", p: 280.0, q: 111 },
    { s: "R", b: "APPLE", m: "IPHONE 14", st: 128, c: "White", g: "Grade B | Classique (non marge)", p: 299.0, q: 103 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Red", g: "Grade B | Marge (VM)", p: 295.0, q: 100 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Blue", g: "Grade B | Classique (non marge)", p: 280.0, q: 96 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Purple", g: "Grade A | Classique (non marge)", p: 315.0, q: 93 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Black", g: "Grade A | Classique (non marge)", p: 315.0, q: 84 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 512, c: "Red", g: "Grade A+ | Classique (non marge)", p: 395.0, q: 72 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 512, c: "Red", g: "Grade A | Classique (non marge)", p: 355.0, q: 68 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Yellow", g: "Grade B | Marge (VM)", p: 295.0, q: 57 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "White", g: "Grade B | Marge (VM)", p: 295.0, q: 50 },
    { s: "R", b: "APPLE", m: "IPHONE 14", st: 128, c: "White", g: "Grade B | Marge (VM)", p: 329.0, q: 49 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Purple", g: "Grade A | Marge (VM)", p: 332.0, q: 44 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 512, c: "Yellow", g: "Grade A | Classique (non marge)", p: 355.0, q: 43 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Red", g: "Grade A+ | Classique (non marge)", p: 345.0, q: 41 },
    { s: "R", b: "APPLE", m: "IPHONE 14", st: 128, c: "White", g: "Grade A | Classique (non marge)", p: 349.0, q: 38 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 295.0, q: 36 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "White", g: "Grade B | Classique (non marge)", p: 280.0, q: 30 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "White", g: "Grade A | Marge (VM)", p: 306.0, q: 30 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Red", g: "Grade A | Marge (VM)", p: 298.0, q: 28 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Purple", g: "Grade A+ | Classique (non marge)", p: 341.0, q: 27 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 512, c: "Yellow", g: "Grade A+ | Classique (non marge)", p: 409.0, q: 24 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Yellow", g: "Grade A | Marge (VM)", p: 329.0, q: 20 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Black", g: "Grade C+ | Marge (VM)", p: 289.0, q: 19 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Red", g: "Grade B | Classique (non marge)", p: 295.0, q: 19 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Yellow", g: "Grade A | Classique (non marge)", p: 315.0, q: 17 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Black", g: "Grade A+ | Classique (non marge)", p: 365.0, q: 16 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "White", g: "Grade A | Classique (non marge)", p: 325.0, q: 14 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 256, c: "Red", g: "Grade A+ | Classique (non marge)", p: 389.0, q: 12 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Purple", g: "Grade A+ | Marge (VM)", p: 347.0, q: 10 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 512, c: "Yellow", g: "Grade B | Classique (non marge)", p: 327.0, q: 9 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Black", g: "Grade C | Classique (non marge)", p: 230.0, q: 8 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Yellow", g: "Grade A+ | Classique (non marge)", p: 341.0, q: 6 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Yellow", g: "Grade A+ | Marge (VM)", p: 366.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 256, c: "Black", g: "Grade C+ | Classique (non marge)", p: 300.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Blue", g: "Grade C | Marge (VM)", p: 251.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Black", g: "Grade C | Marge (VM)", p: 229.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "White", g: "Grade C | Classique (non marge)", p: 230.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Blue", g: "Grade C+ | Marge (VM)", p: 262.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Yellow", g: "Grade B | Classique (non marge)", p: 295.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "White", g: "Grade A+ | Classique (non marge)", p: 345.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Blue", g: "Grade A+ | Classique (non marge)", p: 345.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Red", g: "Grade A+ | Marge (VM)", p: 363.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "White", g: "Grade C | Marge (VM)", p: 229.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Purple", g: "Grade C+ | Marge (VM)", p: 289.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Blue", g: "Grade A+ | Marge (VM)", p: 366.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 256, c: "Red", g: "Grade C+ | Marge (VM)", p: 300.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 256, c: "Purple", g: "Grade B | Classique (non marge)", p: 303.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Blue", g: "Grade C | Classique (non marge)", p: 230.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Blue", g: "Grade A | Classique (non marge)", p: 280.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "White", g: "Grade C+ | Marge (VM)", p: 289.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "Blue", g: "Grade A | Marge (VM)", p: 355.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 128, c: "White", g: "Grade A+ | Marge (VM)", p: 368.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 256, c: "Black", g: "Grade C | Classique (non marge)", p: 250.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 256, c: "White", g: "Grade C+ | Classique (non marge)", p: 300.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 256, c: "Red", g: "Grade C+ | Classique (non marge)", p: 300.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 256, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 300.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 256, c: "Yellow", g: "Grade B | Classique (non marge)", p: 325.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 256, c: "Purple", g: "Grade B | Marge (VM)", p: 355.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 256, c: "Red", g: "Grade B | Marge (VM)", p: 355.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 256, c: "Yellow", g: "Grade A | Classique (non marge)", p: 365.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 256, c: "White", g: "Grade A | Classique (non marge)", p: 365.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14", st: 512, c: "Yellow", g: "Grade A+ | Marge (VM)", p: 447.0, q: 1 },
    { s: "R", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 329.0, q: 149 },
    { s: "R", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 349.0, q: 125 },
    { s: "R", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "Black", g: "Grade A | Classique (non marge)", p: 369.0, q: 32 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "Red", g: "Grade A | Classique (non marge)", p: 338.0, q: 19 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 256, c: "Yellow", g: "Grade A | Classique (non marge)", p: 363.0, q: 17 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "Yellow", g: "Grade A+ | Classique (non marge)", p: 394.0, q: 13 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "Red", g: "Grade A+ | Classique (non marge)", p: 394.0, q: 11 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "Yellow", g: "Grade A | Classique (non marge)", p: 328.0, q: 10 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "Purple", g: "Grade A | Classique (non marge)", p: 324.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "White", g: "Grade A | Classique (non marge)", p: 335.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "Purple", g: "Grade A | Marge (VM)", p: 361.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 512, c: "Red", g: "Grade A+ | Classique (non marge)", p: 456.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "White", g: "Grade A | Marge (VM)", p: 369.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "Purple", g: "Grade A+ | Marge (VM)", p: 415.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "Black", g: "Grade C+ | Marge (VM)", p: 278.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "Purple", g: "Grade B | Classique (non marge)", p: 310.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "Purple", g: "Grade B | Marge (VM)", p: 312.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 338.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "White", g: "Grade A+ | Classique (non marge)", p: 425.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 256, c: "Yellow", g: "Grade A+ | Classique (non marge)", p: 434.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 512, c: "Black", g: "Grade A | Classique (non marge)", p: 445.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "Black", g: "Grade C+ | Classique (non marge)", p: 285.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "White", g: "Grade B | Classique (non marge)", p: 310.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "White", g: "Grade B | Marge (VM)", p: 338.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "Blue", g: "Grade B | Marge (VM)", p: 338.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "Yellow", g: "Grade A | Marge (VM)", p: 361.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "Red", g: "Grade A | Marge (VM)", p: 361.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 128, c: "White", g: "Grade A+ | Marge (VM)", p: 464.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 256, c: "Black", g: "Grade C+ | Classique (non marge)", p: 310.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 256, c: "Black", g: "Grade C+ | Marge (VM)", p: 338.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 256, c: "Yellow", g: "Grade A | Marge (VM)", p: 426.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 256, c: "Purple", g: "Grade A+ | Marge (VM)", p: 448.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 512, c: "Red", g: "Grade C+ | Classique (non marge)", p: 323.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 512, c: "Yellow", g: "Grade A | Classique (non marge)", p: 410.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 512, c: "Red", g: "Grade A | Classique (non marge)", p: 445.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 512, c: "Purple", g: "Grade A | Classique (non marge)", p: 445.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 512, c: "Purple", g: "Grade A+ | Classique (non marge)", p: 456.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PLUS", st: 512, c: "Black", g: "Grade A+ | Classique (non marge)", p: 456.0, q: 1 },
    { s: "R", b: "APPLE", m: "IPHONE 14 PRO", st: 128, c: "Purple", g: "Grade B | Classique (non marge)", p: 429.0, q: 447 },
    { s: "R", b: "APPLE", m: "IPHONE 14 PRO", st: 128, c: "Purple", g: "Grade B | Marge (VM)", p: 469.0, q: 341 },
    { s: "R", b: "APPLE", m: "IPHONE 14 PRO", st: null, c: "Purple", g: "Grade B | Marge (VM)", p: 439.0, q: 150 },
    { s: "R", b: "APPLE", m: "IPHONE 14 PRO", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 429.0, q: 133 },
    { s: "R", b: "APPLE", m: "IPHONE 14 PRO", st: 128, c: "Purple", g: "Grade A | Classique (non marge)", p: 449.0, q: 84 },
    { s: "R", b: "APPLE", m: "IPHONE 14 PRO", st: null, c: "Purple", g: "Grade B | Classique (non marge)", p: 369.0, q: 50 },
    { s: "R", b: "APPLE", m: "IPHONE 14 PRO", st: null, c: "Black", g: "Grade B | Classique (non marge)", p: 379.0, q: 50 },
    { s: "R", b: "APPLE", m: "IPHONE 14 PRO", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 469.0, q: 43 },
    { s: "R", b: "APPLE", m: "IPHONE 14 PRO", st: 128, c: "Purple", g: "Grade A | Marge (VM)", p: 499.0, q: 43 },
    { s: "R", b: "APPLE", m: "IPHONE 14 PRO", st: null, c: "Yellow", g: "Grade B | Classique (non marge)", p: 369.0, q: 25 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PRO", st: 128, c: "Gold", g: "Grade A | Marge (VM)", p: 473.0, q: 6 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PRO", st: 128, c: "Silver", g: "Grade A | Marge (VM)", p: 535.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PRO", st: 128, c: "Silver", g: "Grade B | Classique (non marge)", p: 390.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PRO", st: 128, c: "Gold", g: "Grade A | Classique (non marge)", p: 490.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PRO", st: 128, c: "Black", g: "Grade A | Marge (VM)", p: 535.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PRO", st: 128, c: "Purple", g: "Grade C | Marge (VM)", p: 338.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PRO", st: 128, c: "Purple", g: "Grade A | Classique (non marge)", p: 433.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PRO", st: 128, c: "Gold", g: "Grade A+ | Classique (non marge)", p: 483.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PRO", st: 128, c: "Silver", g: "Grade A | Classique (non marge)", p: 490.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PRO", st: 128, c: "Gold", g: "Grade A+ | Marge (VM)", p: 578.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PRO", st: 256, c: "Black", g: "Grade C | Classique (non marge)", p: 280.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PRO", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 370.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PRO", st: 1024, c: "Gold", g: "Grade A | Classique (non marge)", p: 571.0, q: 1 },
    { s: "R", b: "APPLE", m: "IPHONE 14 PRO MAX", st: 128, c: "Purple", g: "Grade B | Classique (non marge)", p: 499.0, q: 174 },
    { s: "R", b: "APPLE", m: "IPHONE 14 PRO MAX", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 499.0, q: 166 },
    { s: "R", b: "APPLE", m: "IPHONE 14 PRO MAX", st: 128, c: "Black", g: "Grade A | Classique (non marge)", p: 519.0, q: 87 },
    { s: "R", b: "APPLE", m: "IPHONE 14 PRO MAX", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 529.0, q: 58 },
    { s: "R", b: "APPLE", m: "IPHONE 14 PRO MAX", st: 128, c: "Purple", g: "Grade B | Marge (VM)", p: 529.0, q: 50 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PRO MAX", st: 128, c: "Purple", g: "Grade B | Classique (non marge)", p: 430.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PRO MAX", st: 128, c: "Purple", g: "Grade C | Classique (non marge)", p: 350.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PRO MAX", st: 128, c: "Purple", g: "Grade C+ | Marge (VM)", p: 377.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PRO MAX", st: 128, c: "Gold", g: "Grade C+ | Marge (VM)", p: 377.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PRO MAX", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 395.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PRO MAX", st: 128, c: "Purple", g: "Grade C | Marge (VM)", p: 420.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 14 PRO MAX", st: 1024, c: "Black", g: "Grade B | Marge (VM)", p: 535.0, q: 1 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: 128, c: "Black", g: "Grade A | Classique (non marge)", p: 429.0, q: 1862 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 409.0, q: 1090 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 429.0, q: 784 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: 128, c: "Pink", g: "Grade A | Classique (non marge)", p: 429.0, q: 673 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: 128, c: "Pink", g: "Grade A | Marge (VM)", p: 499.0, q: 627 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: null, c: "Black", g: "Grade A | Classique (non marge)", p: 399.0, q: 600 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: 128, c: "Blue", g: "Grade B | Classique (non marge)", p: 409.0, q: 526 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: null, c: "Pink", g: "Grade A | Classique (non marge)", p: 419.0, q: 500 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: null, c: "Pink", g: "Grade A | Marge (VM)", p: 449.0, q: 500 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: 128, c: "Blue", g: "Grade B | Marge (VM)", p: 429.0, q: 436 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Black", g: "Grade C+ | Classique (non marge)", p: 366.0, q: 347 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: 128, c: "Black", g: "Grade A | Marge (VM)", p: 499.0, q: 281 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: 128, c: "Blue", g: "Grade A | Classique (non marge)", p: 429.0, q: 278 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: 128, c: "Blue", g: "Grade A | Marge (VM)", p: 499.0, q: 268 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Blue", g: "Grade B | Classique (non marge)", p: 390.0, q: 259 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: 128, c: "Pink", g: "Grade B | Classique (non marge)", p: 409.0, q: 131 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Blue", g: "Grade B | Marge (VM)", p: 415.0, q: 110 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: 128, c: "Pink", g: "Grade B | Marge (VM)", p: 429.0, q: 98 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: 128, c: "Green", g: "Grade B | Classique (non marge)", p: 409.0, q: 91 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Black", g: "Grade C | Classique (non marge)", p: 350.0, q: 76 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: 128, c: "Green", g: "Grade B | Marge (VM)", p: 429.0, q: 63 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Pink", g: "Grade B | Classique (non marge)", p: 390.0, q: 62 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Black", g: "Grade C+ | Marge (VM)", p: 426.0, q: 59 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Green", g: "Grade B | Classique (non marge)", p: 390.0, q: 54 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Pink", g: "Grade B | Marge (VM)", p: 447.0, q: 52 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 479.0, q: 49 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 390.0, q: 46 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: 128, c: "Green", g: "Grade A | Classique (non marge)", p: 429.0, q: 45 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: 128, c: "Green", g: "Grade A | Marge (VM)", p: 499.0, q: 40 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Blue", g: "Grade A | Classique (non marge)", p: 405.0, q: 39 },
    { s: "R", b: "APPLE", m: "IPHONE 15", st: 256, c: "Black", g: "Grade B | Marge (VM)", p: 499.0, q: 36 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 256, c: "Black", g: "Grade A+ | Classique (non marge)", p: 515.0, q: 29 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Green", g: "Grade B | Marge (VM)", p: 447.0, q: 28 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Black", g: "Grade C | Marge (VM)", p: 366.0, q: 25 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 256, c: "Blue", g: "Grade B | Classique (non marge)", p: 428.0, q: 25 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Blue", g: "Grade C | Classique (non marge)", p: 350.0, q: 23 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 256, c: "Black", g: "Grade C+ | Classique (non marge)", p: 430.0, q: 18 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Black", g: "Grade A | Classique (non marge)", p: 405.0, q: 15 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Black", g: "Grade A+ | Classique (non marge)", p: 440.0, q: 14 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 256, c: "Black", g: "Grade C | Classique (non marge)", p: 385.0, q: 11 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 256, c: "Blue", g: "Grade B | Marge (VM)", p: 518.0, q: 11 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 256, c: "Pink", g: "Grade B | Classique (non marge)", p: 475.0, q: 9 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Blue", g: "Grade A | Marge (VM)", p: 464.0, q: 8 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 440.0, q: 7 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Green", g: "Grade A | Classique (non marge)", p: 425.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Blue", g: "Grade C+ | Marge (VM)", p: 426.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Yellow", g: "Grade B | Marge (VM)", p: 447.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 256, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 430.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Yellow", g: "Grade B | Classique (non marge)", p: 410.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Pink", g: "Grade C+ | Marge (VM)", p: 426.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Blue", g: "Grade A+ | Classique (non marge)", p: 440.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 256, c: "Black", g: "Grade A | Classique (non marge)", p: 505.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Yellow", g: "Grade A | Classique (non marge)", p: 405.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Black", g: "Grade A | Marge (VM)", p: 464.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Green", g: "Grade A+ | Marge (VM)", p: 480.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 256, c: "Black", g: "Grade B | Marge (VM)", p: 518.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Blue", g: "Grade C | Marge (VM)", p: 366.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Green", g: "Grade C+ | Classique (non marge)", p: 390.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Yellow", g: "Grade C+ | Marge (VM)", p: 426.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Green", g: "Grade A+ | Classique (non marge)", p: 440.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Green", g: "Grade A | Marge (VM)", p: 464.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Yellow", g: "Grade A | Marge (VM)", p: 464.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 128, c: "Blue", g: "Grade A+ | Marge (VM)", p: 480.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 256, c: "Pink", g: "Grade C+ | Classique (non marge)", p: 430.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 256, c: "Green", g: "Grade B | Classique (non marge)", p: 475.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 256, c: "Blue", g: "Grade A | Classique (non marge)", p: 505.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 256, c: "Yellow", g: "Grade A | Classique (non marge)", p: 505.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15", st: 256, c: "Green", g: "Grade A+ | Classique (non marge)", p: 515.0, q: 1 },
    { s: "R", b: "APPLE", m: "IPHONE 15 PLUS", st: 128, c: "Blue", g: "Grade A | Classique (non marge)", p: 479.0, q: 246 },
    { s: "R", b: "APPLE", m: "IPHONE 15 PLUS", st: 128, c: "Blue", g: "Grade A | Marge (VM)", p: 499.0, q: 239 },
    { s: "R", b: "APPLE", m: "IPHONE 15 PLUS", st: 128, c: "Black", g: "Grade A | Classique (non marge)", p: 479.0, q: 183 },
    { s: "R", b: "APPLE", m: "IPHONE 15 PLUS", st: 128, c: "Black", g: "Grade A | Marge (VM)", p: 499.0, q: 178 },
    { s: "R", b: "APPLE", m: "IPHONE 15 PLUS", st: 128, c: "Pink", g: "Grade A | Classique (non marge)", p: 479.0, q: 82 },
    { s: "R", b: "APPLE", m: "IPHONE 15 PLUS", st: 128, c: "Pink", g: "Grade A | Marge (VM)", p: 499.0, q: 81 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PLUS", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 425.0, q: 9 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PLUS", st: 128, c: "Black", g: "Grade A+ | Classique (non marge)", p: 475.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PLUS", st: 128, c: "Yellow", g: "Brand New | Classique (non marge)", p: 630.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PLUS", st: 256, c: "Pink", g: "Grade B | Classique (non marge)", p: 456.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PLUS", st: 128, c: "Black", g: "Grade C+ | Classique (non marge)", p: 395.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PLUS", st: 128, c: "Pink", g: "Grade B | Classique (non marge)", p: 425.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PLUS", st: 256, c: "Black", g: "Grade C+ | Classique (non marge)", p: 435.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PLUS", st: 256, c: "Blue", g: "Grade B | Classique (non marge)", p: 446.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PLUS", st: 256, c: "Blue", g: "Grade B | Marge (VM)", p: 545.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PLUS", st: 128, c: "Black", g: "Grade C | Classique (non marge)", p: 355.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PLUS", st: 128, c: "Black", g: "Grade A+ | Marge (VM)", p: 429.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PLUS", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 464.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PLUS", st: 128, c: "Pink", g: "Grade B | Marge (VM)", p: 464.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PLUS", st: 128, c: "Yellow", g: "Grade B | Marge (VM)", p: 464.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PLUS", st: 128, c: "Pink", g: "Grade A+ | Classique (non marge)", p: 475.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PLUS", st: 256, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 405.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PLUS", st: 256, c: "Black", g: "Grade C | Classique (non marge)", p: 415.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PLUS", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 456.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PLUS", st: 512, c: "Black", g: "Grade C+ | Classique (non marge)", p: 485.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PLUS", st: 512, c: "Blue", g: "Grade C | Marge (VM)", p: 486.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 465.0, q: 416 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "Grey", g: "Grade B | Classique (non marge)", p: 520.0, q: 388 },
    { s: "R", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Blue", g: "Grade B | Classique (non marge)", p: 529.0, q: 294 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 435.0, q: 279 },
    { s: "R", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Blue", g: "Grade B | Marge (VM)", p: 539.0, q: 259 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "Blue", g: "Grade B | Classique (non marge)", p: 505.0, q: 221 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "Grey", g: "Grade C+ | Classique (non marge)", p: 490.0, q: 197 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Grey", g: "Grade B | Classique (non marge)", p: 450.0, q: 189 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 500.0, q: 180 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "Grey", g: "Grade A | Classique (non marge)", p: 600.0, q: 136 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Grey", g: "Grade A | Classique (non marge)", p: 460.0, q: 133 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 455.0, q: 125 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "Black", g: "Grade A | Classique (non marge)", p: 600.0, q: 100 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "Black", g: "Grade C+ | Classique (non marge)", p: 510.0, q: 81 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Black", g: "Grade A | Classique (non marge)", p: 525.0, q: 68 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Blue", g: "Grade A | Classique (non marge)", p: 525.0, q: 63 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Grey", g: "Grade C+ | Classique (non marge)", p: 475.0, q: 48 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Blue", g: "Grade B | Classique (non marge)", p: 500.0, q: 33 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "White", g: "Grade B | Classique (non marge)", p: 520.0, q: 25 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "White", g: "Grade A | Classique (non marge)", p: 525.0, q: 23 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Blue", g: "Grade A+ | Classique (non marge)", p: 500.0, q: 22 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "Blue", g: "Grade A | Classique (non marge)", p: 600.0, q: 22 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Black", g: "Grade C+ | Classique (non marge)", p: 475.0, q: 18 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Grey", g: "Grade A+ | Classique (non marge)", p: 500.0, q: 18 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "Black", g: "Grade A+ | Classique (non marge)", p: 670.0, q: 16 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Black", g: "Grade A+ | Classique (non marge)", p: 560.0, q: 15 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "Grey", g: "Grade A+ | Classique (non marge)", p: 591.0, q: 14 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Blue", g: "Grade B | Marge (VM)", p: 545.0, q: 12 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Grey", g: "Grade A | Marge (VM)", p: 595.0, q: 12 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "White", g: "Grade A | Classique (non marge)", p: 620.0, q: 8 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "White", g: "Grade C+ | Classique (non marge)", p: 510.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "Grey", g: "Grade A | Marge (VM)", p: 676.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Grey", g: "Grade B | Marge (VM)", p: 545.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 545.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Blue", g: "Grade A | Marge (VM)", p: 595.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "Grey", g: "Grade A+ | Marge (VM)", p: 731.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "White", g: "Grade C+ | Classique (non marge)", p: 475.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "White", g: "Grade B | Marge (VM)", p: 545.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Grey", g: "Grade A+ | Marge (VM)", p: 580.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "Black", g: "Grade A | Marge (VM)", p: 595.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "Grey", g: "Grade B | Marge (VM)", p: 551.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "Blue", g: "Grade A | Marge (VM)", p: 583.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "White", g: "Grade A+ | Classique (non marge)", p: 591.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "Blue", g: "Grade A+ | Classique (non marge)", p: 635.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 128, c: "White", g: "Grade A+ | Classique (non marge)", p: 560.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "Black", g: "Grade C | Classique (non marge)", p: 435.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "Blue", g: "Grade B | Marge (VM)", p: 551.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "Black", g: "Grade B | Marge (VM)", p: 595.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 256, c: "Black", g: "Grade A | Marge (VM)", p: 676.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 512, c: "Grey", g: "Grade B | Classique (non marge)", p: 610.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 512, c: "Black", g: "Grade A | Classique (non marge)", p: 675.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO", st: 1024, c: "Black", g: "Grade A | Classique (non marge)", p: 720.0, q: 1 },
    { s: "R", b: "APPLE", m: "IPHONE 15 PRO MAX", st: null, c: "Mix", g: "Grade B | Classique (non marge)", p: 549.0, q: 200 },
    { s: "R", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Grey", g: "Grade B | Classique (non marge)", p: 619.0, q: 92 },
    { s: "R", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 619.0, q: 63 },
    { s: "R", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Blue", g: "Grade B | Classique (non marge)", p: 619.0, q: 34 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Grey", g: "Grade B | Marge (VM)", p: 665.0, q: 23 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Black", g: "Grade A | Classique (non marge)", p: 630.0, q: 12 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Grey", g: "Grade A+ | Classique (non marge)", p: 578.0, q: 7 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "White", g: "Grade B | Classique (non marge)", p: 610.0, q: 7 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Grey", g: "Grade A | Classique (non marge)", p: 630.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 570.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Blue", g: "Grade B | Classique (non marge)", p: 570.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Black", g: "Grade C | Marge (VM)", p: 589.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Blue", g: "Grade B | Marge (VM)", p: 622.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Grey", g: "Grade C | Classique (non marge)", p: 540.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Grey", g: "Grade C+ | Classique (non marge)", p: 580.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Grey", g: "Grade C+ | Marge (VM)", p: 589.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Grey", g: "Grade C | Marge (VM)", p: 589.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Blue", g: "Grade C | Marge (VM)", p: 589.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Grey", g: "Grade B | Classique (non marge)", p: 610.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Black", g: "Grade B | Marge (VM)", p: 665.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Black", g: "Grade C+ | Classique (non marge)", p: 580.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "White", g: "Grade A | Classique (non marge)", p: 630.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Blue", g: "Grade C+ | Marge (VM)", p: 633.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Black", g: "Grade C+ | Marge (VM)", p: 633.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "White", g: "Grade C+ | Marge (VM)", p: 633.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "White", g: "Grade B | Marge (VM)", p: 665.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 256, c: "Blue", g: "Grade A+ | Classique (non marge)", p: 680.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 1024, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 620.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 15 PRO MAX", st: 1024, c: "Black", g: "Grade A | Classique (non marge)", p: 730.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Green", g: "Grade A+ | Classique (non marge)", p: 555.0, q: 247 },
    { s: "R", b: "APPLE", m: "IPHONE 16", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 519.0, q: 183 },
    { s: "R", b: "APPLE", m: "IPHONE 16", st: 128, c: "Black", g: "Grade A | Classique (non marge)", p: 549.0, q: 100 },
    { s: "R", b: "APPLE", m: "IPHONE 16", st: 128, c: "Blue", g: "Grade B | Classique (non marge)", p: 519.0, q: 92 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Green", g: "Grade B | Classique (non marge)", p: 555.0, q: 67 },
    { s: "R", b: "APPLE", m: "IPHONE 16", st: 128, c: "Blue", g: "Grade A | Classique (non marge)", p: 549.0, q: 67 },
    { s: "R", b: "APPLE", m: "IPHONE 16", st: 128, c: "Pink", g: "Grade A | Classique (non marge)", p: 549.0, q: 67 },
    { s: "R", b: "APPLE", m: "IPHONE 16", st: 128, c: "Pink", g: "Grade A | Marge (VM)", p: 619.0, q: 67 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Green", g: "Grade A | Classique (non marge)", p: 550.0, q: 60 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Black", g: "Grade A+ | Classique (non marge)", p: 555.0, q: 57 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "White", g: "Grade A+ | Classique (non marge)", p: 555.0, q: 54 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Black", g: "Grade A | Classique (non marge)", p: 550.0, q: 51 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Blue", g: "Grade B | Classique (non marge)", p: 555.0, q: 49 },
    { s: "R", b: "APPLE", m: "IPHONE 16", st: 128, c: "Blue", g: "Grade A | Marge (VM)", p: 619.0, q: 40 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Black", g: "Grade C+ | Classique (non marge)", p: 540.0, q: 36 },
    { s: "R", b: "APPLE", m: "IPHONE 16", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 589.0, q: 35 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Blue", g: "Grade A | Classique (non marge)", p: 550.0, q: 32 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "White", g: "Grade A | Classique (non marge)", p: 550.0, q: 31 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 555.0, q: 25 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "White", g: "Grade B | Classique (non marge)", p: 523.0, q: 18 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Pink", g: "Grade A+ | Classique (non marge)", p: 580.0, q: 18 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Black", g: "Grade C | Classique (non marge)", p: 498.0, q: 13 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Pink", g: "Grade A | Classique (non marge)", p: 570.0, q: 9 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Black", g: "Grade C | Marge (VM)", p: 578.0, q: 9 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Black", g: "Grade C+ | Marge (VM)", p: 556.0, q: 8 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Green", g: "Grade C+ | Classique (non marge)", p: 540.0, q: 7 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Green", g: "Grade B | Marge (VM)", p: 605.0, q: 7 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Blue", g: "Grade A+ | Classique (non marge)", p: 555.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Pink", g: "Grade B | Marge (VM)", p: 605.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Blue", g: "Grade B | Marge (VM)", p: 605.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Blue", g: "Grade C | Marge (VM)", p: 578.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "White", g: "Grade B | Marge (VM)", p: 605.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 256, c: "Black", g: "Grade C | Classique (non marge)", p: 543.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 256, c: "Black", g: "Grade C+ | Classique (non marge)", p: 615.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 635.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "White", g: "Grade C+ | Classique (non marge)", p: 540.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "White", g: "Grade A+ | Marge (VM)", p: 633.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Black", g: "Grade A+ | Marge (VM)", p: 633.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 256, c: "Pink", g: "Grade C | Classique (non marge)", p: 543.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 256, c: "Black", g: "Grade A+ | Classique (non marge)", p: 685.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Blue", g: "Grade C | Classique (non marge)", p: 500.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 540.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "White", g: "Grade C | Marge (VM)", p: 578.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "White", g: "Grade C+ | Marge (VM)", p: 589.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 605.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Blue", g: "Grade A | Marge (VM)", p: 622.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "White", g: "Grade A | Marge (VM)", p: 622.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 128, c: "Blue", g: "Grade A+ | Marge (VM)", p: 633.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 256, c: "Blue", g: "Grade C | Classique (non marge)", p: 575.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 256, c: "White", g: "Grade A+ | Classique (non marge)", p: 614.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 256, c: "Green", g: "Grade C+ | Classique (non marge)", p: 615.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 256, c: "Blue", g: "Grade C+ | Marge (VM)", p: 622.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 256, c: "Green", g: "Grade B | Classique (non marge)", p: 635.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 256, c: "Black", g: "Grade C+ | Marge (VM)", p: 638.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 256, c: "Pink", g: "Grade B | Marge (VM)", p: 693.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 256, c: "Black", g: "Grade B | Marge (VM)", p: 693.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 256, c: "Pink", g: "Grade A | Marge (VM)", p: 714.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 256, c: "Black", g: "Grade A | Marge (VM)", p: 714.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16", st: 256, c: "Black", g: "Grade A+ | Marge (VM)", p: 747.0, q: 1 },
    { s: "R", b: "APPLE", m: "IPHONE 16 PRO", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 699.0, q: 93 },
    { s: "R", b: "APPLE", m: "IPHONE 16 PRO", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 739.0, q: 85 },
    { s: "R", b: "APPLE", m: "IPHONE 16 PRO", st: 128, c: "Yellow", g: "Grade B | Classique (non marge)", p: 699.0, q: 76 },
    { s: "R", b: "APPLE", m: "IPHONE 16 PRO", st: 128, c: "Yellow", g: "Grade B | Marge (VM)", p: 739.0, q: 71 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 128, c: "Beige", g: "Grade A | Classique (non marge)", p: 750.0, q: 6 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 256, c: "Grey", g: "Grade B | Classique (non marge)", p: 740.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 128, c: "Grey", g: "Grade A | Classique (non marge)", p: 750.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 690.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 256, c: "White", g: "Grade A | Classique (non marge)", p: 795.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 128, c: "Beige", g: "Grade A+ | Classique (non marge)", p: 770.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 128, c: "Beige", g: "Grade A+ | Marge (VM)", p: 840.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 256, c: "Grey", g: "Grade A | Classique (non marge)", p: 795.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 128, c: "Beige", g: "Grade B | Classique (non marge)", p: 690.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 128, c: "Grey", g: "Grade A | Marge (VM)", p: 818.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 128, c: "Beige", g: "Grade A | Marge (VM)", p: 818.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 256, c: "Beige", g: "Grade B | Classique (non marge)", p: 740.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 256, c: "White", g: "Grade A+ | Classique (non marge)", p: 810.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 256, c: "Beige", g: "Grade A+ | Classique (non marge)", p: 810.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 128, c: "Black", g: "Grade C+ | Classique (non marge)", p: 630.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 128, c: "White", g: "Grade C+ | Classique (non marge)", p: 630.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 128, c: "White", g: "Grade B | Classique (non marge)", p: 690.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 128, c: "Grey", g: "Grade B | Marge (VM)", p: 753.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 753.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 128, c: "Grey", g: "Grade A+ | Classique (non marge)", p: 770.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 128, c: "White", g: "Grade A | Marge (VM)", p: 818.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 128, c: "White", g: "Grade A+ | Marge (VM)", p: 840.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 256, c: "Beige", g: "Grade C+ | Classique (non marge)", p: 665.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 256, c: "Beige", g: "Grade C | Marge (VM)", p: 665.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 256, c: "White", g: "Grade B | Classique (non marge)", p: 740.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 256, c: "Beige", g: "Grade B | Marge (VM)", p: 753.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 256, c: "Beige", g: "Grade A | Classique (non marge)", p: 795.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 256, c: "Beige", g: "Brand New | Classique (non marge)", p: 930.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 512, c: "Grey", g: "Grade B | Classique (non marge)", p: 775.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO", st: 1024, c: "Beige", g: "Grade A | Classique (non marge)", p: 1000.0, q: 1 },
    { s: "R", b: "APPLE", m: "IPHONE 16 PRO MAX", st: null, c: "Mix", g: "Grade B | Classique (non marge)", p: 669.0, q: 200 },
    { s: "R", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "Yellow", g: "Grade B | Classique (non marge)", p: 719.0, q: 103 },
    { s: "R", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "Grey", g: "Grade A | Classique (non marge)", p: 749.0, q: 94 },
    { s: "R", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 719.0, q: 77 },
    { s: "R", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "Grey", g: "Grade A | Marge (VM)", p: 869.0, q: 63 },
    { s: "R", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "Yellow", g: "Grade A | Classique (non marge)", p: 749.0, q: 44 },
    { s: "R", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "Black", g: "Grade B | Marge (VM)", p: 819.0, q: 38 },
    { s: "R", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "White", g: "Grade A | Classique (non marge)", p: 749.0, q: 30 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "Beige", g: "Grade A | Classique (non marge)", p: 810.0, q: 16 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "Beige", g: "Grade A+ | Classique (non marge)", p: 840.0, q: 16 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 512, c: "Black", g: "Grade A | Classique (non marge)", p: 827.0, q: 11 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 790.0, q: 6 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "Grey", g: "Grade A | Classique (non marge)", p: 770.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "Beige", g: "Grade B | Classique (non marge)", p: 790.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "Grey", g: "Grade A | Marge (VM)", p: 840.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "White", g: "Grade B | Marge (VM)", p: 818.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "Grey", g: "Grade A+ | Classique (non marge)", p: 840.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "Black", g: "Grade B | Marge (VM)", p: 862.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "Beige", g: "Grade B | Marge (VM)", p: 862.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 512, c: "Beige", g: "Grade C | Classique (non marge)", p: 695.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "White", g: "Grade B | Classique (non marge)", p: 790.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "Black", g: "Grade A | Classique (non marge)", p: 810.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "Beige", g: "Grade A | Marge (VM)", p: 883.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 256, c: "Beige", g: "Grade A+ | Marge (VM)", p: 916.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 512, c: "Beige", g: "Grade B | Classique (non marge)", p: 820.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 512, c: "Black", g: "Grade A+ | Classique (non marge)", p: 893.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 512, c: "White", g: "Grade A | Classique (non marge)", p: 895.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16 PRO MAX", st: 512, c: "Beige", g: "Grade A+ | Marge (VM)", p: 1025.0, q: 1 },
    { s: "R", b: "APPLE", m: "IPHONE 16E", st: 128, c: "Black", g: "Grade A | Classique (non marge)", p: 449.0, q: 432 },
    { s: "R", b: "APPLE", m: "IPHONE 16E", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 419.0, q: 93 },
    { s: "R", b: "APPLE", m: "IPHONE 16E", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 469.0, q: 45 },
    { s: "F", b: "APPLE", m: "IPHONE 16E", st: 256, c: "Black", g: "Grade A+ | Classique (non marge)", p: 452.0, q: 12 },
    { s: "F", b: "APPLE", m: "IPHONE 16E", st: 256, c: "White", g: "Grade A+ | Classique (non marge)", p: 452.0, q: 8 },
    { s: "F", b: "APPLE", m: "IPHONE 16E", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 455.0, q: 7 },
    { s: "F", b: "APPLE", m: "IPHONE 16E", st: 256, c: "Black", g: "Grade A | Classique (non marge)", p: 442.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 16E", st: 256, c: "Black", g: "Grade C | Classique (non marge)", p: 388.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 16E", st: 128, c: "Black", g: "Grade A+ | Classique (non marge)", p: 410.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16E", st: 128, c: "White", g: "Grade A+ | Classique (non marge)", p: 410.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16E", st: 256, c: "White", g: "Grade C+ | Classique (non marge)", p: 420.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16E", st: 256, c: "White", g: "Grade C | Marge (VM)", p: 423.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16E", st: 256, c: "White", g: "Grade B | Classique (non marge)", p: 455.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16E", st: 256, c: "Black", g: "Grade C+ | Marge (VM)", p: 480.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16E", st: 256, c: "Black", g: "Grade A+ | Marge (VM)", p: 524.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 16E", st: 512, c: "White", g: "Grade A+ | Classique (non marge)", p: 508.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 256, c: "Black", g: "Grade A+ | Classique (non marge)", p: 725.0, q: 68 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 256, c: "White", g: "Grade A+ | Classique (non marge)", p: 725.0, q: 47 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 256, c: "Blue", g: "Grade A+ | Classique (non marge)", p: 725.0, q: 41 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 256, c: "Purple", g: "Grade A+ | Classique (non marge)", p: 685.0, q: 18 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 256, c: "Green", g: "Grade A+ | Classique (non marge)", p: 725.0, q: 13 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 512, c: "Black", g: "Grade A+ | Classique (non marge)", p: 885.0, q: 12 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 256, c: "Black", g: "Grade A | Classique (non marge)", p: 715.0, q: 9 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 512, c: "Purple", g: "Grade A+ | Classique (non marge)", p: 885.0, q: 8 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 256, c: "Blue", g: "Grade A | Classique (non marge)", p: 675.0, q: 6 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 512, c: "White", g: "Grade A+ | Classique (non marge)", p: 840.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 512, c: "White", g: "Brand New | Classique (non marge)", p: 970.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 512, c: "Green", g: "Grade A+ | Classique (non marge)", p: 885.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 512, c: "Purple", g: "Brand New | Classique (non marge)", p: 970.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 705.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 256, c: "White", g: "Grade A | Classique (non marge)", p: 715.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 512, c: "Blue", g: "Grade A+ | Classique (non marge)", p: 885.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 256, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 690.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 256, c: "Blue", g: "Grade A | Marge (VM)", p: 780.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 256, c: "Blue", g: "Grade A+ | Marge (VM)", p: 791.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 256, c: "Green", g: "Grade C+ | Classique (non marge)", p: 690.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 256, c: "Green", g: "Grade B | Classique (non marge)", p: 705.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 256, c: "Blue", g: "Grade B | Classique (non marge)", p: 705.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 256, c: "Purple", g: "Grade A | Classique (non marge)", p: 715.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 256, c: "Black", g: "Grade A | Marge (VM)", p: 736.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 256, c: "Green", g: "Grade A | Marge (VM)", p: 780.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 256, c: "Purple", g: "Grade A | Marge (VM)", p: 780.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 512, c: "Green", g: "Grade A | Classique (non marge)", p: 865.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 512, c: "Black", g: "Grade A+ | Marge (VM)", p: 965.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 512, c: "Blue", g: "Brand New | Classique (non marge)", p: 970.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17", st: 512, c: "Green", g: "Brand New | Classique (non marge)", p: 970.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO", st: 512, c: "Blue", g: "Grade A+ | Classique (non marge)", p: 1160.0, q: 12 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO", st: 512, c: "Orange", g: "Grade A+ | Classique (non marge)", p: 1130.0, q: 8 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO", st: 1024, c: "Orange", g: "Grade A+ | Classique (non marge)", p: 1250.0, q: 8 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO", st: 1024, c: "Blue", g: "Grade A+ | Classique (non marge)", p: 1250.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO", st: 256, c: "Silver", g: "Grade A+ | Classique (non marge)", p: 990.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO", st: 512, c: "Orange", g: "Grade A | Classique (non marge)", p: 1059.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO", st: 1024, c: "Orange", g: "Brand New | Classique (non marge)", p: 1450.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO", st: 256, c: "Blue", g: "Grade B | Classique (non marge)", p: 960.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO", st: 512, c: "Silver", g: "Grade A+ | Classique (non marge)", p: 1105.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO", st: 1024, c: "Blue", g: "Grade A | Classique (non marge)", p: 1172.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO", st: 1024, c: "Silver", g: "Grade A+ | Classique (non marge)", p: 1220.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO", st: 256, c: "Blue", g: "Grade A | Classique (non marge)", p: 980.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO", st: 512, c: "Silver", g: "Grade C+ | Classique (non marge)", p: 1120.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO", st: 512, c: "Blue", g: "Grade A | Classique (non marge)", p: 1150.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO", st: 512, c: "Silver", g: "Grade A | Classique (non marge)", p: 1150.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO", st: 1024, c: "Blue", g: "Grade B | Classique (non marge)", p: 1165.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO MAX", st: 256, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 1085.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO MAX", st: 256, c: "Orange", g: "Grade B | Classique (non marge)", p: 1100.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO MAX", st: 2048, c: "Silver", g: "Grade A+ | Classique (non marge)", p: 1711.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO MAX", st: 256, c: "Silver", g: "Grade B | Classique (non marge)", p: 1100.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO MAX", st: 1024, c: "Blue", g: "Grade A | Classique (non marge)", p: 1520.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO MAX", st: 2048, c: "Blue", g: "Grade C+ | Classique (non marge)", p: 1656.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO MAX", st: 2048, c: "Orange", g: "Grade A+ | Classique (non marge)", p: 1890.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO MAX", st: 256, c: "Silver", g: "Grade C | Classique (non marge)", p: 1070.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO MAX", st: 256, c: "Blue", g: "Grade B | Marge (VM)", p: 1199.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO MAX", st: 512, c: "Silver", g: "Grade C+ | Classique (non marge)", p: 1285.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO MAX", st: 512, c: "Silver", g: "Grade B | Marge (VM)", p: 1417.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO MAX", st: 1024, c: "Blue", g: "Grade A+ | Classique (non marge)", p: 1485.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO MAX", st: 1024, c: "Silver", g: "Grade A+ | Classique (non marge)", p: 1540.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO MAX", st: 2048, c: "Blue", g: "Grade A | Classique (non marge)", p: 1720.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO MAX", st: 2048, c: "Blue", g: "Grade B | Classique (non marge)", p: 1830.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO MAX", st: 2048, c: "Blue", g: "Grade A+ | Classique (non marge)", p: 1890.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 17 PRO MAX", st: 2048, c: "Blue", g: "Grade A+ | Marge (VM)", p: 2001.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 32, c: "Black", g: "Grade BC | Marge (VM)", p: 44.0, q: 85 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 128, c: "Black", g: "Grade BC | Classique (non marge)", p: 39.0, q: 34 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 128, c: "Black", g: "Grade BC | Marge (VM)", p: 55.0, q: 26 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 32, c: "Black", g: "Grade AB | Classique (non marge)", p: 50.0, q: 22 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 32, c: "Black", g: "Grade AB | Marge (VM)", p: 48.0, q: 14 },
    { s: "D", b: "APPLE", m: "IPHONE 7", st: 128, c: "Noir", g: "Grade B | Tva classique", p: 85.0, q: 10 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 128, c: "Black", g: "Grade AB | Classique (non marge)", p: 65.0, q: 10 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 32, c: "Silver", g: "Grade AB | Marge (VM)", p: 42.0, q: 9 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 128, c: "Gold", g: "Grade BC | Marge (VM)", p: 48.0, q: 7 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 128, c: "Jet Black", g: "Grade BC | Marge (VM)", p: 55.0, q: 7 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 32, c: "Black", g: "Grade BC | Classique (non marge)", p: 40.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 32, c: "Gold", g: "Grade BC | Marge (VM)", p: 44.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 128, c: "Jet Black", g: "Grade BC | Classique (non marge)", p: 39.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 128, c: "Silver", g: "Grade AB | Marge (VM)", p: 54.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 32, c: "Silver", g: "Grade BC | Marge (VM)", p: 44.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 32, c: "Rose Gold", g: "Grade AB | Marge (VM)", p: 55.0, q: 4 },
    { s: "D", b: "APPLE", m: "IPHONE 7", st: 256, c: "Noir", g: "Grade C | Tva sur marge", p: 83.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 32, c: "Jet Black", g: "Grade BC | Marge (VM)", p: 44.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 32, c: "Gold", g: "Grade AB | Classique (non marge)", p: 50.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 128, c: "Black", g: "Grade AB | Marge (VM)", p: 55.0, q: 3 },
    { s: "D", b: "APPLE", m: "IPHONE 7", st: 128, c: "Noir", g: "Grade B | Tva sur marge", p: 85.0, q: 2 },
    { s: "D", b: "APPLE", m: "IPHONE 7", st: 128, c: "Or rose", g: "Grade B | Tva sur marge", p: 88.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 32, c: "Rose Gold", g: "Grade AB | Classique (non marge)", p: 50.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 128, c: "Rose Gold", g: "Grade BC | Marge (VM)", p: 43.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 128, c: "Silver", g: "Grade BC | Classique (non marge)", p: 50.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 128, c: "Rose Gold", g: "Grade AB | Marge (VM)", p: 55.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 128, c: "Gold", g: "Grade AB | Marge (VM)", p: 55.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 128, c: "Silver", g: "Grade BC | Marge (VM)", p: 55.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 256, c: "Jet Black", g: "Grade BC | Marge (VM)", p: 58.0, q: 2 },
    { s: "D", b: "APPLE", m: "IPHONE 7", st: 128, c: "Argent", g: "Grade B | Tva classique", p: 87.0, q: 1 },
    { s: "D", b: "APPLE", m: "IPHONE 7", st: 128, c: "Rouge", g: "Grade B | Tva sur marge", p: 94.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 32, c: "Silver", g: "Grade AB | Classique (non marge)", p: 50.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 32, c: "Gold", g: "Grade AB | Marge (VM)", p: 55.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 128, c: "Red", g: "Grade BC | Classique (non marge)", p: 39.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 128, c: "Gold", g: "Grade BC | Classique (non marge)", p: 50.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 128, c: "Rose Gold", g: "Grade BC | Classique (non marge)", p: 50.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 128, c: "Red", g: "Grade BC | Marge (VM)", p: 55.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 128, c: "Silver", g: "Grade AB | Classique (non marge)", p: 65.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 128, c: "Red", g: "Grade AB | Marge (VM)", p: 71.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 256, c: "Red", g: "Grade BC | Classique (non marge)", p: 46.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 256, c: "Jet Black", g: "Grade BC | Classique (non marge)", p: 46.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 256, c: "Rose Gold", g: "Grade BC | Classique (non marge)", p: 47.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 7", st: 256, c: "Black", g: "Grade BC | Marge (VM)", p: 66.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 64, c: "Grey", g: "Grade B | Classique (non marge)", p: 57.0, q: 15 },
    { s: "D", b: "APPLE", m: "IPHONE 8", st: 64, c: "Gris sideral", g: "Grade B | Tva classique", p: 89.0, q: 13 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 64, c: "Grey", g: "Grade C | Marge (VM)", p: 55.0, q: 12 },
    { s: "D", b: "APPLE", m: "IPHONE 8", st: 64, c: "Gris sideral", g: "Grade B | Tva sur marge", p: 99.0, q: 6 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 64, c: "Grey", g: "Grade B | Marge (VM)", p: 82.0, q: 6 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 64, c: "Grey", g: "Grade C+ | Marge (VM)", p: 58.0, q: 5 },
    { s: "D", b: "APPLE", m: "IPHONE 8", st: 64, c: "Gris sideral", g: "Grade C | Tva sur marge", p: 94.0, q: 4 },
    { s: "D", b: "APPLE", m: "IPHONE 8", st: 64, c: "Argent", g: "Grade A | Tva classique", p: 109.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 64, c: "Silver", g: "Grade A | Classique (non marge)", p: 85.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 256, c: "Grey", g: "Grade C | Classique (non marge)", p: 59.0, q: 4 },
    { s: "D", b: "APPLE", m: "IPHONE 8", st: 64, c: "Or", g: "Grade B | Tva classique", p: 94.0, q: 3 },
    { s: "D", b: "APPLE", m: "IPHONE 8", st: 64, c: "Gris sideral", g: "Grade A | Tva classique", p: 105.0, q: 3 },
    { s: "D", b: "APPLE", m: "IPHONE 8", st: 256, c: "Gris sideral", g: "Grade C | Tva classique", p: 87.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 64, c: "Silver", g: "Grade B | Classique (non marge)", p: 57.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 64, c: "Gold", g: "Grade A | Classique (non marge)", p: 100.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 256, c: "Grey", g: "Grade B | Classique (non marge)", p: 105.0, q: 3 },
    { s: "D", b: "APPLE", m: "IPHONE 8", st: 64, c: "Argent", g: "Grade B | Tva classique", p: 93.0, q: 2 },
    { s: "D", b: "APPLE", m: "IPHONE 8", st: 256, c: "Gris sideral", g: "Grade C | Tva sur marge", p: 100.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 64, c: "Grey", g: "Grade C+ | Classique (non marge)", p: 53.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 64, c: "Gold", g: "Grade C | Classique (non marge)", p: 55.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 64, c: "Silver", g: "Grade C | Marge (VM)", p: 55.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 64, c: "Gold", g: "Grade B | Classique (non marge)", p: 57.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 64, c: "Gold", g: "Grade B | Marge (VM)", p: 63.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 256, c: "Silver", g: "Grade B | Marge (VM)", p: 71.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 256, c: "Grey", g: "Grade C | Marge (VM)", p: 77.0, q: 2 },
    { s: "D", b: "APPLE", m: "IPHONE 8", st: 64, c: "Gris sideral", g: "Grade C | Tva classique", p: 87.0, q: 1 },
    { s: "D", b: "APPLE", m: "IPHONE 8", st: 64, c: "Noir", g: "Grade A | Tva classique", p: 93.0, q: 1 },
    { s: "D", b: "APPLE", m: "IPHONE 8", st: 64, c: "Argent", g: "Grade B | Tva sur marge", p: 99.0, q: 1 },
    { s: "D", b: "APPLE", m: "IPHONE 8", st: 64, c: "Or", g: "Grade B | Tva sur marge", p: 106.0, q: 1 },
    { s: "D", b: "APPLE", m: "IPHONE 8", st: 256, c: "Or", g: "Grade C | Tva classique", p: 93.0, q: 1 },
    { s: "D", b: "APPLE", m: "IPHONE 8", st: 256, c: "Argent", g: "Grade C | Tva sur marge", p: 100.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 64, c: "Silver", g: "Grade C | Classique (non marge)", p: 50.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 64, c: "Red", g: "Grade C+ | Classique (non marge)", p: 53.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 64, c: "Silver", g: "Grade B | Marge (VM)", p: 82.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 64, c: "Grey", g: "Grade A | Classique (non marge)", p: 85.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 64, c: "Gold", g: "Grade A | Marge (VM)", p: 98.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 64, c: "Grey", g: "Grade A | Marge (VM)", p: 109.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 64, c: "Silver", g: "Grade A+ | Marge (VM)", p: 131.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 256, c: "Gold", g: "Grade C | Classique (non marge)", p: 70.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 256, c: "Silver", g: "Grade C | Marge (VM)", p: 77.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE 8", st: 256, c: "Grey", g: "Grade B | Marge (VM)", p: 115.0, q: 1 },
    { s: "R", b: "APPLE", m: "IPHONE AIR", st: 256, c: "Black", g: "Grade A | Classique (non marge)", p: 769.0, q: 108 },
    { s: "R", b: "APPLE", m: "IPHONE AIR", st: 256, c: "Blue", g: "Grade A | Classique (non marge)", p: 769.0, q: 96 },
    { s: "R", b: "APPLE", m: "IPHONE AIR", st: 256, c: "Blue", g: "Grade A | Marge (VM)", p: 799.0, q: 67 },
    { s: "R", b: "APPLE", m: "IPHONE AIR", st: 256, c: "Black", g: "Grade A | Marge (VM)", p: 799.0, q: 41 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 512, c: "Gold", g: "Grade A | Classique (non marge)", p: 668.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 1024, c: "Blue", g: "Grade A+ | Classique (non marge)", p: 952.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 512, c: "Black", g: "Grade B | Classique (non marge)", p: 654.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 512, c: "Black", g: "Grade A | Classique (non marge)", p: 661.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 512, c: "White", g: "Grade A | Classique (non marge)", p: 668.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 1024, c: "Black", g: "Grade A | Classique (non marge)", p: 990.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 1024, c: "Blue", g: "Grade A | Classique (non marge)", p: 990.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 1024, c: "Gold", g: "Grade A+ | Classique (non marge)", p: 1005.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 256, c: "Blue", g: "Grade B | Classique (non marge)", p: 560.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 256, c: "White", g: "Grade B | Marge (VM)", p: 611.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 256, c: "Black", g: "Grade A | Marge (VM)", p: 627.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 512, c: "White", g: "Grade C+ | Classique (non marge)", p: 633.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 512, c: "Gold", g: "Grade B | Classique (non marge)", p: 668.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 512, c: "Black", g: "Grade A+ | Classique (non marge)", p: 677.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 512, c: "Gold", g: "Grade A+ | Classique (non marge)", p: 677.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 512, c: "Gold", g: "Brand New | Classique (non marge)", p: 795.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 1024, c: "Blue", g: "Grade B | Classique (non marge)", p: 889.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 1024, c: "Black", g: "Grade B | Classique (non marge)", p: 916.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 1024, c: "White", g: "Grade A | Classique (non marge)", p: 990.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 1024, c: "White", g: "Grade A+ | Marge (VM)", p: 991.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 1024, c: "Black", g: "Grade B | Marge (VM)", p: 998.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 1024, c: "Blue", g: "Grade A+ | Marge (VM)", p: 1001.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 1024, c: "Black", g: "Grade A | Marge (VM)", p: 1001.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 1024, c: "Black", g: "Grade A+ | Classique (non marge)", p: 1005.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE AIR", st: 1024, c: "Blue", g: "Grade B | Marge (VM)", p: 1058.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Black", g: "Grade B | Classique (non marge)", p: 61.0, q: 2300 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Black", g: "Grade C+ | Classique (non marge)", p: 53.0, q: 1344 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 64, c: "Noir", g: "Grade C | Tva classique", p: 85.0, q: 1286 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Black", g: "Grade A | Classique (non marge)", p: 72.0, q: 1059 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 64, c: "Noir", g: "Grade B | Tva classique", p: 83.0, q: 825 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "White", g: "Grade B | Classique (non marge)", p: 80.0, q: 370 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Black", g: "Grade C | Classique (non marge)", p: 65.0, q: 327 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Black", g: "Grade A+ | Classique (non marge)", p: 66.0, q: 264 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 64, c: "Noir", g: "Grade A | Tva classique", p: 95.0, q: 179 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 128, c: "Noir", g: "Grade C | Tva classique", p: 91.0, q: 139 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "Black", g: "Grade C | Classique (non marge)", p: 60.0, q: 126 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Red", g: "Grade B | Classique (non marge)", p: 61.0, q: 117 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 65.0, q: 94 },
    { s: "R", b: "APPLE", m: "IPHONE SE", st: 64, c: "Black", g: "Grade B | Classique (non marge)", p: 99.0, q: 84 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "White", g: "Grade A | Classique (non marge)", p: 57.0, q: 78 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 64, c: "Rouge", g: "Grade B | Tva classique", p: 83.0, q: 48 },
    { s: "R", b: "APPLE", m: "IPHONE SE", st: 64, c: "Black", g: "Grade B | Marge (VM)", p: 110.88, q: 47 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Black", g: "Grade B | Marge (VM)", p: 54.0, q: 41 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 64, c: "Blanc", g: "Grade B | Tva classique", p: 99.0, q: 36 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 64, c: "Noir", g: "Grade B | Tva sur marge", p: 89.0, q: 35 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "Black", g: "Grade C+ | Classique (non marge)", p: 70.0, q: 35 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "White", g: "Grade A+ | Classique (non marge)", p: 92.0, q: 28 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 64, c: "Noir", g: "Grade C | Tva sur marge", p: 93.0, q: 26 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Black", g: "Grade C | Marge (VM)", p: 50.0, q: 26 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "White", g: "Grade B | Marge (VM)", p: 71.0, q: 26 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 128, c: "Noir", g: "Grade B | Tva classique", p: 95.0, q: 25 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Black", g: "Grade C+ | Marge (VM)", p: 60.0, q: 18 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "Black", g: "Grade C | Marge (VM)", p: 66.0, q: 18 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 128, c: "Noir", g: "Grade C | Tva sur marge", p: 99.0, q: 15 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Red", g: "Grade B | Marge (VM)", p: 78.0, q: 15 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 64, c: "Blanc", g: "Grade C | Tva classique", p: 70.0, q: 14 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 64, c: "Rouge", g: "Grade B | Tva sur marge", p: 101.0, q: 14 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "White", g: "Grade C | Classique (non marge)", p: 45.0, q: 13 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 32, c: "Grey", g: "Grade AB | Classique (non marge)", p: 42.0, q: 12 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "White", g: "Grade A | Classique (non marge)", p: 68.0, q: 11 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 94.0, q: 10 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 64, c: "Blanc", g: "Grade A | Tva classique", p: 103.0, q: 9 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 32, c: "Grey", g: "Grade BC | Classique (non marge)", p: 25.0, q: 8 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "White", g: "Grade C | Classique (non marge)", p: 75.0, q: 8 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Red", g: "Grade A+ | Classique (non marge)", p: 91.0, q: 7 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "Black", g: "Grade A+ | Classique (non marge)", p: 121.0, q: 7 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 128, c: "Blanc", g: "Grade C | Tva classique", p: 98.0, q: 6 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Red", g: "Swap | Classique (non marge)", p: 98.0, q: 6 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "White", g: "Grade C+ | Classique (non marge)", p: 53.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Black", g: "Grade A | Marge (VM)", p: 62.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Black", g: "Swap | Classique (non marge)", p: 105.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "White", g: "Grade B | Classique (non marge)", p: 85.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "Black", g: "Grade A | Classique (non marge)", p: 90.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 256, c: "Black", g: "Grade C+ | Classique (non marge)", p: 61.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Red", g: "Grade A | Classique (non marge)", p: 95.0, q: 4 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "Red", g: "Grade B | Classique (non marge)", p: 85.0, q: 4 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 64, c: "Rouge", g: "Grade C | Tva classique", p: 87.0, q: 3 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 64, c: "Rouge", g: "Grade A | Tva classique", p: 110.0, q: 3 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 128, c: "Blanc", g: "Grade C | Tva sur marge", p: 106.0, q: 3 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 128, c: "Blanc", g: "Grade B | Tva classique", p: 109.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Red", g: "Grade C+ | Classique (non marge)", p: 85.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "Red", g: "Grade C+ | Classique (non marge)", p: 70.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "White", g: "Grade C | Marge (VM)", p: 82.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "White", g: "Grade B | Marge (VM)", p: 93.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "Red", g: "Grade B | Marge (VM)", p: 104.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "White", g: "Grade A+ | Classique (non marge)", p: 121.0, q: 3 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 64, c: "Or rose", g: "Grade B | Tva sur marge", p: 83.0, q: 2 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 64, c: "Gris", g: "Grade B | Tva classique", p: 87.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Rose Gold", g: "Grade AB | Marge (VM)", p: 54.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Red", g: "Grade A | Marge (VM)", p: 62.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "White", g: "Grade A | Marge (VM)", p: 62.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Grey", g: "Grade AB | Classique (non marge)", p: 65.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "White", g: "Grade A | Marge (VM)", p: 115.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "Red", g: "Grade A | Classique (non marge)", p: 120.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "White", g: "Grade A+ | Marge (VM)", p: 132.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 256, c: "Black", g: "Grade C | Marge (VM)", p: 60.0, q: 2 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 64, c: "Noir", g: "Mixte | Tva sur marge", p: 85.0, q: 1 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 64, c: "Rouge", g: "Grade C | Tva sur marge", p: 93.0, q: 1 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 64, c: "Blanc", g: "Grade C | Tva sur marge", p: 94.0, q: 1 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 128, c: "Argent", g: "Grade C | Tva classique", p: 105.0, q: 1 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 128, c: "Or rose", g: "Grade B | Tva sur marge", p: 107.0, q: 1 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 128, c: "Rouge", g: "Grade C | Tva classique", p: 109.0, q: 1 },
    { s: "D", b: "APPLE", m: "IPHONE SE", st: 128, c: "Argent", g: "Grade B | Tva classique", p: 110.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 16, c: "Grey", g: "Grade AB | Classique (non marge)", p: 33.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 32, c: "Silver", g: "Grade BC | Classique (non marge)", p: 25.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Grey", g: "Grade BC | Classique (non marge)", p: 35.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Red", g: "Grade C+ | Marge (VM)", p: 60.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "White", g: "Grade C+ | Marge (VM)", p: 60.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Red", g: "Grade C | Classique (non marge)", p: 65.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "White", g: "Grade C | Marge (VM)", p: 71.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Red", g: "Grade C | Marge (VM)", p: 82.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Red", g: "Grade A+ | Marge (VM)", p: 93.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "Black", g: "Grade A+ | Marge (VM)", p: 100.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 64, c: "White", g: "Swap | Classique (non marge)", p: 105.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "Red", g: "Grade C | Marge (VM)", p: 66.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "Rose Gold", g: "Grade AB | Marge (VM)", p: 68.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "White", g: "Grade C+ | Marge (VM)", p: 77.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "White", g: "Grade C+ | Classique (non marge)", p: 85.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "Red", g: "Grade C | Classique (non marge)", p: 88.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "Red", g: "Grade C+ | Marge (VM)", p: 93.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "Black", g: "Grade C+ | Marge (VM)", p: 93.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "Black", g: "Swap | Classique (non marge)", p: 130.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "Red", g: "Grade A+ | Marge (VM)", p: 133.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 128, c: "Black", g: "Grade A+ | Marge (VM)", p: 246.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 256, c: "Black", g: "Grade C | Classique (non marge)", p: 65.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 256, c: "White", g: "Grade C | Classique (non marge)", p: 65.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 256, c: "White", g: "Grade B | Classique (non marge)", p: 68.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 256, c: "Black", g: "Grade C+ | Marge (VM)", p: 126.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE SE", st: 256, c: "Black", g: "Grade A | Marge (VM)", p: 164.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE X", st: 256, c: "Silver", g: "Grade C+ | Classique (non marge)", p: 90.0, q: 3 },
    { s: "D", b: "APPLE", m: "IPHONE X", st: 64, c: "Gris sideral", g: "Grade C | Tva sur marge", p: 112.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE X", st: 64, c: "Grey", g: "Grade C | Marge (VM)", p: 88.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE X", st: 64, c: "Grey", g: "Grade C | Classique (non marge)", p: 65.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE X", st: 64, c: "Grey", g: "Grade B | Classique (non marge)", p: 85.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE X", st: 256, c: "Silver", g: "Grade C+ | Marge (VM)", p: 88.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE X", st: 256, c: "Grey", g: "Grade C+ | Marge (VM)", p: 99.0, q: 1 },
    { s: "D", b: "APPLE", m: "IPHONE XR", st: 64, c: "Noir", g: "Grade C | Tva classique", p: 104.0, q: 26 },
    { s: "F", b: "APPLE", m: "IPHONE XR", st: 64, c: "Black", g: "Grade C+ | Classique (non marge)", p: 75.0, q: 11 },
    { s: "F", b: "APPLE", m: "IPHONE XR", st: 64, c: "Black", g: "Grade C | Classique (non marge)", p: 85.0, q: 7 },
    { s: "D", b: "APPLE", m: "IPHONE XR", st: 64, c: "Blanc", g: "Grade C | Tva classique", p: 109.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE XR", st: 64, c: "Black", g: "Grade C+ | Marge (VM)", p: 64.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE XR", st: 64, c: "Black", g: "Grade C | Marge (VM)", p: 77.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE XR", st: 64, c: "White", g: "Grade C | Classique (non marge)", p: 85.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE XR", st: 64, c: "Red", g: "Grade B | Marge (VM)", p: 88.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE XR", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 90.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE XS MAX", st: 64, c: "Gold", g: "Swap | Classique (non marge)", p: 163.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE XS MAX", st: 64, c: "Grey", g: "Swap | Classique (non marge)", p: 173.0, q: 5 },
    { s: "F", b: "APPLE", m: "IPHONE XS MAX", st: 256, c: "Silver", g: "Swap | Classique (non marge)", p: 201.0, q: 3 },
    { s: "F", b: "APPLE", m: "IPHONE XS MAX", st: 64, c: "Grey", g: "Grade A | Classique (non marge)", p: 155.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE XS MAX", st: 64, c: "Silver", g: "Swap | Classique (non marge)", p: 173.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE XS MAX", st: 512, c: "Silver", g: "Swap | Classique (non marge)", p: 219.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE XS MAX", st: 512, c: "Grey", g: "Swap | Classique (non marge)", p: 219.0, q: 2 },
    { s: "F", b: "APPLE", m: "IPHONE XS MAX", st: 64, c: "Gold", g: "Grade C | Marge (VM)", p: 99.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE XS MAX", st: 64, c: "Gold", g: "Grade C+ | Marge (VM)", p: 109.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE XS MAX", st: 64, c: "Grey", g: "Grade C+ | Marge (VM)", p: 109.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE XS MAX", st: 64, c: "Gold", g: "Grade C | Classique (non marge)", p: 110.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE XS MAX", st: 64, c: "Gold", g: "Grade A | Classique (non marge)", p: 130.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE XS MAX", st: 64, c: "Grey", g: "Grade A+ | Classique (non marge)", p: 150.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE XS MAX", st: 256, c: "Grey", g: "Grade C | Marge (VM)", p: 131.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE XS MAX", st: 256, c: "Gold", g: "Grade B | Marge (VM)", p: 164.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE XS MAX", st: 256, c: "Grey", g: "Swap | Classique (non marge)", p: 211.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE XS MAX", st: 512, c: "Silver", g: "Grade C+ | Marge (VM)", p: 114.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE XS MAX", st: 512, c: "Grey", g: "Grade C | Marge (VM)", p: 133.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE XS MAX", st: 512, c: "Gold", g: "Grade A+ | Classique (non marge)", p: 230.0, q: 1 },
    { s: "F", b: "APPLE", m: "IPHONE XS MAX", st: 512, c: "Grey", g: "Grade A+ | Marge (VM)", p: 251.0, q: 1 },
    { s: "F", b: "GOOGLE", m: "PIXEL 6", st: 128, c: "Orange", g: "Grade C+ | Marge (VM)", p: 93.0, q: 1 },
    { s: "F", b: "GOOGLE", m: "PIXEL 6", st: 128, c: "Black", g: "Grade C | Marge (VM)", p: 99.0, q: 1 },
    { s: "F", b: "GOOGLE", m: "PIXEL 6", st: 128, c: "Black", g: "Grade C+ | Marge (VM)", p: 120.0, q: 1 },
    { s: "F", b: "GOOGLE", m: "PIXEL 6", st: 128, c: "Green", g: "Grade B | Classique (non marge)", p: 130.0, q: 1 },
    { s: "F", b: "GOOGLE", m: "PIXEL 6", st: 128, c: "Black", g: "Grade A+ | Classique (non marge)", p: 160.0, q: 1 },
    { s: "F", b: "GOOGLE", m: "PIXEL 7 PRO", st: 128, c: "Grey", g: "Grade C | Marge (VM)", p: 159.0, q: 1 },
    { s: "F", b: "GOOGLE", m: "PIXEL 7 PRO", st: 128, c: "Black", g: "Grade C | Marge (VM)", p: 159.0, q: 1 },
    { s: "F", b: "GOOGLE", m: "PIXEL 7 PRO", st: 128, c: "Black", g: "Grade C+ | Marge (VM)", p: 186.0, q: 1 },
    { s: "F", b: "GOOGLE", m: "PIXEL 7 PRO", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 218.0, q: 1 },
    { s: "F", b: "GOOGLE", m: "PIXEL 7 PRO", st: 128, c: "White", g: "Grade A | Marge (VM)", p: 262.0, q: 1 },
    { s: "F", b: "HONOR", m: "200", st: 512, c: "Black", g: "Grade C | Classique (non marge)", p: 150.0, q: 1 },
    { s: "F", b: "HONOR", m: "200 PRO", st: 512, c: "White", g: "Grade C | Marge (VM)", p: 229.0, q: 1 },
    { s: "D", b: "HONOR", m: "200 SMART", st: 256, c: "Noir", g: "Grade C | Tva classique", p: 100.0, q: 1 },
    { s: "F", b: "HONOR", m: "200 SMART", st: 256, c: "Black", g: "Grade BC | Marge (VM)", p: 88.0, q: 1 },
    { s: "F", b: "HONOR", m: "200 SMART", st: 256, c: "Green", g: "Grade AB | Marge (VM)", p: 104.0, q: 1 },
    { s: "F", b: "HONOR", m: "200 SMART", st: 256, c: "Black", g: "Grade AB | Marge (VM)", p: 104.0, q: 1 },
    { s: "D", b: "HONOR", m: "90 LITE", st: 256, c: "Noir", g: "Grade C | Tva classique", p: 109.0, q: 2 },
    { s: "F", b: "HONOR", m: "90 LITE", st: 256, c: "Black", g: "Grade BC | Classique (non marge)", p: 85.0, q: 2 },
    { s: "F", b: "HONOR", m: "90 LITE", st: 256, c: "Black", g: "Grade AB | Marge (VM)", p: 115.0, q: 2 },
    { s: "D", b: "HONOR", m: "90 LITE", st: 256, c: "Argent", g: "Grade C | Tva classique", p: 109.0, q: 1 },
    { s: "F", b: "HONOR", m: "90 LITE", st: 256, c: "Silver", g: "Grade BC | Classique (non marge)", p: 85.0, q: 1 },
    { s: "F", b: "HONOR", m: "90 LITE", st: 256, c: "Black", g: "Grade AB | Classique (non marge)", p: 105.0, q: 1 },
    { s: "F", b: "HUAWEI", m: "MATE 20 PRO", st: 128, c: "Black", g: "Grade BC | Marge (VM)", p: 104.0, q: 2 },
    { s: "F", b: "HUAWEI", m: "MATE 20 PRO", st: 128, c: "Blue", g: "Grade BC | Classique (non marge)", p: 95.0, q: 1 },
    { s: "F", b: "HUAWEI", m: "MATE 20 PRO", st: 128, c: "Blue", g: "Grade AB | Marge (VM)", p: 164.0, q: 1 },
    { s: "F", b: "HUAWEI", m: "P20", st: 64, c: "Twilight", g: "Grade BC | Marge (VM)", p: 50.0, q: 1 },
    { s: "D", b: "HUAWEI", m: "P20 LITE", st: 64, c: "Noir", g: "Grade C | Tva sur marge", p: 113.0, q: 2 },
    { s: "F", b: "HUAWEI", m: "P20 LITE", st: 64, c: "Black", g: "Grade BC | Classique (non marge)", p: 35.0, q: 1 },
    { s: "F", b: "HUAWEI", m: "P30 PRO", st: 128, c: "Teal", g: "Grade BC | Marge (VM)", p: 131.0, q: 2 },
    { s: "F", b: "HUAWEI", m: "P30 PRO", st: 128, c: "Black", g: "Grade AB | Marge (VM)", p: 191.0, q: 2 },
    { s: "F", b: "HUAWEI", m: "P30 PRO", st: 128, c: "Teal", g: "Grade AB | Marge (VM)", p: 191.0, q: 2 },
    { s: "F", b: "HUAWEI", m: "P30 PRO", st: 128, c: "Twilight", g: "Grade AB | Marge (VM)", p: 191.0, q: 2 },
    { s: "F", b: "HUAWEI", m: "P30 PRO", st: 128, c: "Black", g: "Grade BC | Marge (VM)", p: 131.0, q: 1 },
    { s: "F", b: "HUAWEI", m: "P30 PRO", st: 128, c: "Blue", g: "Grade AB | Marge (VM)", p: 191.0, q: 1 },
    { s: "F", b: "HUAWEI", m: "P30 PRO", st: 256, c: "Silver", g: "Grade AB | Marge (VM)", p: 268.0, q: 1 },
    { s: "F", b: "HUAWEI", m: "P40 PRO", st: 256, c: "Black", g: "Grade C | Marge (VM)", p: 96.0, q: 1 },
    { s: "F", b: "OPPO", m: "FIND X3 NEO", st: 256, c: "Silver", g: "Grade AB | Marge (VM)", p: 142.0, q: 1 },
    { s: "F", b: "OPPO", m: "FIND X3 NEO", st: 256, c: "Black", g: "Grade AB | Marge (VM)", p: 142.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A05", st: 128, c: "Noir", g: "Grade C | Tva sur marge", p: 100.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A12", st: 64, c: "Noir", g: "Grade B | Tva sur marge", p: 94.0, q: 1 },
    { s: "R", b: "SAMSUNG", m: "GALAXY A13", st: 64, c: "Black", g: "Grade B | Classique (non marge)", p: 90.0, q: 112 },
    { s: "R", b: "SAMSUNG", m: "GALAXY A13", st: 64, c: "Black", g: "Grade B | Marge (VM)", p: 100.8, q: 107 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A13", st: 64, c: "Noir", g: "Grade C | Tva classique", p: 82.0, q: 4 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A13", st: 64, c: "Blanc", g: "Grade B | Tva sur marge", p: 99.0, q: 3 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A13", st: 64, c: "Bleu", g: "Grade C | Tva classique", p: 82.0, q: 2 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A13", st: 64, c: "Bleu", g: "Grade C | Tva sur marge", p: 88.0, q: 2 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A13", st: 64, c: "Noir", g: "Grade B | Tva classique", p: 96.0, q: 2 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A13", st: 64, c: "Blanc", g: "Grade B | Tva classique", p: 98.0, q: 2 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A13", st: 128, c: "Noir", g: "Grade C | Tva classique", p: 96.0, q: 2 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A13", st: 64, c: "Bleu", g: "Grade B | Tva classique", p: 98.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A13", st: 64, c: "Noir", g: "Grade B | Tva sur marge", p: 99.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A13", st: 128, c: "Mixte", g: "Grade C | Tva sur marge", p: 88.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A13", st: 128, c: "Noir", g: "Grade C | Tva sur marge", p: 94.0, q: 1 },
    { s: "R", b: "SAMSUNG", m: "GALAXY A14", st: 64, c: "Black", g: "Grade B | Classique (non marge)", p: 81.0, q: 88 },
    { s: "R", b: "SAMSUNG", m: "GALAXY A14", st: 64, c: "Black", g: "Grade B | Marge (VM)", p: 90.72, q: 56 },
    { s: "R", b: "SAMSUNG", m: "GALAXY A14", st: 64, c: "Black", g: "Grade A | Classique (non marge)", p: 99.0, q: 32 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A14", st: 64, c: "Noir", g: "Grade B | Tva sur marge", p: 97.0, q: 16 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A14", st: 64, c: "Noir", g: "Grade C | Tva sur marge", p: 92.0, q: 14 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A14", st: 64, c: "Noir", g: "Grade B | Tva classique", p: 93.0, q: 5 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A14", st: 128, c: "Noir", g: "Grade C | Tva sur marge", p: 94.0, q: 5 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A14", st: 64, c: "Vert", g: "Grade B | Tva classique", p: 93.0, q: 3 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A14", st: 128, c: "Argent", g: "Grade C | Tva sur marge", p: 94.0, q: 2 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A14", st: 64, c: "Argent", g: "Grade C | Tva sur marge", p: 94.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A20E", st: 32, c: "Bleu", g: "Grade B | Tva classique", p: 93.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A20E", st: 32, c: "Orange", g: "Grade B | Tva sur marge", p: 94.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A20E", st: 32, c: "Bleu", g: "Grade B | Tva sur marge", p: 94.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A23", st: 64, c: "Orange", g: "Grade C | Tva classique", p: 89.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A23", st: 128, c: "Mixte", g: "Grade C | Tva sur marge", p: 77.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A32", st: 64, c: "Noir", g: "Grade A | Tva classique", p: 109.0, q: 15 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A32", st: 128, c: "Noir", g: "Grade B | Tva classique", p: 88.0, q: 14 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A32", st: 128, c: "Noir", g: "Grade C | Tva classique", p: 93.0, q: 3 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A32", st: 128, c: "Blanc", g: "Grade C | Tva sur marge", p: 88.0, q: 2 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A32", st: 64, c: "Noir", g: "Grade C | Tva classique", p: 82.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A32", st: 64, c: "Noir", g: "Grade B | Tva classique", p: 93.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A34", st: 128, c: "Noir", g: "Grade C | Tva classique", p: 99.0, q: 6 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A34", st: 128, c: "Mixte", g: "Grade C | Tva sur marge", p: 84.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A40", st: 64, c: "Blanc", g: "Grade B | Tva classique", p: 93.0, q: 2 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A40", st: 64, c: "Blanc", g: "Grade B | Tva sur marge", p: 100.0, q: 2 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A40", st: 64, c: "Noir", g: "Grade B | Tva sur marge", p: 100.0, q: 2 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A40", st: 64, c: "Noir", g: "Grade B | Tva classique", p: 93.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A50", st: 64, c: "Noir", g: "Grade C | Tva classique", p: 82.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A50", st: 128, c: "Noir", g: "Grade C | Tva classique", p: 87.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A50", st: 128, c: "Bleu", g: "Grade C | Tva sur marge", p: 94.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A50", st: 128, c: "Orange", g: "Grade C | Tva sur marge", p: 94.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A50", st: 128, c: "Noir", g: "Grade B | Tva classique", p: 104.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A50", st: 128, c: "Blanc", g: "Grade B | Tva sur marge", p: 112.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A50", st: 128, c: "Orange", g: "Grade B | Tva classique", p: 112.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A52S", st: 128, c: "Noir", g: "Grade C | Tva classique", p: 98.0, q: 3 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A52S", st: 256, c: "Noir", g: "Grade A | Tva classique", p: 77.0, q: 2 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A52S", st: 128, c: "Vert", g: "Grade C | Tva classique", p: 98.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY A52S", st: 128, c: "Blanc", g: "Grade C | Tva classique", p: 98.0, q: 1 },
    { s: "R", b: "SAMSUNG", m: "GALAXY A53", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 135.0, q: 68 },
    { s: "R", b: "SAMSUNG", m: "GALAXY A53", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 151.2, q: 57 },
    { s: "R", b: "SAMSUNG", m: "GALAXY A54", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 189.0, q: 181 },
    { s: "R", b: "SAMSUNG", m: "GALAXY A54", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 211.68, q: 157 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S21", st: 128, c: "Grey", g: "Grade B | Classique (non marge)", p: 162.0, q: 135 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S21", st: 128, c: "Grey", g: "Grade B | Marge (VM)", p: 181.44, q: 59 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S21 FE", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 157.0, q: 98 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S21 FE", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 175.84, q: 65 },
    { s: "D", b: "SAMSUNG", m: "GALAXY S21 FE", st: 128, c: "Mixte", g: "Grade C | Tva classique", p: 100.82, q: 1 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S22", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 229.0, q: 320 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S22", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 179.0, q: 266 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S22", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 269.0, q: 35 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S22", st: 128, c: "Green", g: "Grade B | Classique (non marge)", p: 229.0, q: 34 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S22", st: 128, c: "Green", g: "Grade B | Marge (VM)", p: 179.0, q: 30 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S22", st: 128, c: "Purple", g: "Grade B | Classique (non marge)", p: 229.0, q: 30 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S22 ULTRA", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 379.0, q: 70 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S22 ULTRA", st: 256, c: "Black", g: "Grade B | Marge (VM)", p: 424.48, q: 54 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S22 ULTRA", st: 128, c: "Marron", g: "Grade B | Classique (non marge)", p: 359.0, q: 49 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S22 ULTRA", st: 128, c: "Marron", g: "Grade B | Marge (VM)", p: 402.08, q: 47 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 289.0, q: 918 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 319.0, q: 798 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23", st: 128, c: "Purple", g: "Grade B | Classique (non marge)", p: 289.0, q: 206 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23", st: 128, c: "Purple", g: "Grade B | Marge (VM)", p: 319.0, q: 158 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23", st: 128, c: "Purple", g: "Grade A | Marge (VM)", p: 359.0, q: 116 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 339.0, q: 83 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23", st: 256, c: "Black", g: "Grade B | Marge (VM)", p: 399.0, q: 56 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23", st: 256, c: "Green", g: "Grade B | Classique (non marge)", p: 339.0, q: 48 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23", st: 256, c: "Green", g: "Grade B | Marge (VM)", p: 399.0, q: 44 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23", st: 128, c: "White", g: "Grade B | Classique (non marge)", p: 289.0, q: 36 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23", st: 256, c: "Black", g: "Grade A | Marge (VM)", p: 439.0, q: 35 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23", st: 128, c: "White", g: "Grade B | Marge (VM)", p: 319.0, q: 33 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23", st: 128, c: "Green", g: "Grade A | Marge (VM)", p: 359.0, q: 33 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23", st: 256, c: "Purple", g: "Grade B | Classique (non marge)", p: 339.0, q: 32 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23 FE", st: 128, c: "Black", g: "Grade A | Marge (VM)", p: 309.0, q: 315 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23 FE", st: 128, c: "Black", g: "Grade A | Classique (non marge)", p: 239.0, q: 206 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23 FE", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 219.0, q: 198 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23 FE", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 279.0, q: 169 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23 FE", st: 128, c: "Green", g: "Grade A | Marge (VM)", p: 309.0, q: 86 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23 FE", st: 128, c: "Green", g: "Grade B | Classique (non marge)", p: 219.0, q: 55 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23 FE", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 261.0, q: 32 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S23 ULTRA", st: 512, c: "Black", g: "Grade B | Classique (non marge)", p: 439.0, q: 35 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S24", st: 128, c: "Purple", g: "Grade B | Classique (non marge)", p: 329.0, q: 254 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S24", st: 128, c: "Purple", g: "Grade B | Marge (VM)", p: 359.0, q: 237 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S24", st: 128, c: "Black", g: "Grade B | Classique (non marge)", p: 329.0, q: 176 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S24", st: 128, c: "Purple", g: "Grade A | Marge (VM)", p: 399.0, q: 176 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S24", st: 128, c: "Black", g: "Grade B | Marge (VM)", p: 359.0, q: 160 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S24", st: 128, c: "Grey", g: "Grade A | Marge (VM)", p: 399.0, q: 158 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S24", st: 128, c: "Black", g: "Grade A | Marge (VM)", p: 399.0, q: 148 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S24", st: 128, c: "Grey", g: "Grade B | Classique (non marge)", p: 329.0, q: 138 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S24", st: 128, c: "Grey", g: "Grade B | Marge (VM)", p: 359.0, q: 137 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S24", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 379.0, q: 136 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S24", st: 256, c: "Black", g: "Grade B | Marge (VM)", p: 439.0, q: 127 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S24", st: 256, c: "Black", g: "Grade A | Marge (VM)", p: 479.0, q: 122 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S24", st: 128, c: "Purple", g: "Grade A | Classique (non marge)", p: 349.0, q: 62 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S24", st: 256, c: "Purple", g: "Grade A | Marge (VM)", p: 479.0, q: 53 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S24", st: 256, c: "Purple", g: "Grade B | Classique (non marge)", p: 379.0, q: 45 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S24", st: 256, c: "Purple", g: "Grade B | Marge (VM)", p: 439.0, q: 40 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S24", st: 128, c: "Black", g: "Grade A | Classique (non marge)", p: 349.0, q: 36 },
    { s: "R", b: "SAMSUNG", m: "GALAXY S24", st: 128, c: "Yellow", g: "Grade A | Marge (VM)", p: 399.0, q: 32 },
    { s: "D", b: "SAMSUNG", m: "GALAXY S9", st: 64, c: "Noir", g: "Grade C | Tva classique", p: 87.0, q: 1 },
    { s: "D", b: "SAMSUNG", m: "GALAXY S9", st: 64, c: "Noir", g: "Grade B | Tva classique", p: 101.0, q: 1 },
    { s: "R", b: "SAMSUNG", m: "GALAXY Z FOLD6", st: 256, c: "Grey", g: "Grade A | Classique (non marge)", p: 756.0, q: 349 },
    { s: "R", b: "XIAOMI", m: "13T", st: 256, c: "Black", g: "Grade A | Classique (non marge)", p: 225.0, q: 77 },
    { s: "R", b: "XIAOMI", m: "13T", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 207.0, q: 61 },
    { s: "R", b: "XIAOMI", m: "13T", st: 256, c: "Black", g: "Grade B | Marge (VM)", p: 231.84, q: 37 },
    { s: "R", b: "XIAOMI", m: "13T", st: 256, c: "Black", g: "Grade A | Marge (VM)", p: 252.0, q: 31 },
    { s: "D", b: "XIAOMI", m: "13T", st: 256, c: "Noir", g: "Grade B | Tva classique", p: 87.0, q: 2 },
    { s: "F", b: "XIAOMI", m: "15", st: 512, c: "Black", g: "Grade A+ | Classique (non marge)", p: 433.0, q: 10 },
    { s: "F", b: "XIAOMI", m: "15", st: 512, c: "White", g: "Grade B | Marge (VM)", p: 458.0, q: 4 },
    { s: "F", b: "XIAOMI", m: "15", st: 256, c: "Black", g: "Grade A+ | Classique (non marge)", p: 455.0, q: 2 },
    { s: "F", b: "XIAOMI", m: "15", st: 512, c: "Black", g: "Grade C+ | Classique (non marge)", p: 389.0, q: 2 },
    { s: "F", b: "XIAOMI", m: "15", st: 512, c: "Black", g: "Grade B | Marge (VM)", p: 448.0, q: 2 },
    { s: "F", b: "XIAOMI", m: "15", st: 512, c: "Green", g: "Grade B | Marge (VM)", p: 502.0, q: 2 },
    { s: "F", b: "XIAOMI", m: "15", st: 512, c: "Black", g: "Grade A | Marge (VM)", p: 524.0, q: 2 },
    { s: "F", b: "XIAOMI", m: "15", st: 256, c: "Green", g: "Grade C+ | Classique (non marge)", p: 362.0, q: 1 },
    { s: "F", b: "XIAOMI", m: "15", st: 256, c: "Black", g: "Grade A | Classique (non marge)", p: 435.0, q: 1 },
    { s: "F", b: "XIAOMI", m: "15", st: 256, c: "Black", g: "Grade A | Marge (VM)", p: 491.0, q: 1 },
    { s: "F", b: "XIAOMI", m: "15", st: 512, c: "Green", g: "Grade A | Classique (non marge)", p: 424.0, q: 1 },
    { s: "F", b: "XIAOMI", m: "15", st: 512, c: "Black", g: "Grade C | Marge (VM)", p: 458.0, q: 1 },
    { s: "F", b: "XIAOMI", m: "15", st: 512, c: "Black", g: "Grade B | Classique (non marge)", p: 460.0, q: 1 },
    { s: "F", b: "XIAOMI", m: "15", st: 512, c: "Black", g: "Grade A | Classique (non marge)", p: 480.0, q: 1 },
    { s: "F", b: "XIAOMI", m: "15", st: 512, c: "Green", g: "Grade C+ | Marge (VM)", p: 480.0, q: 1 },
    { s: "F", b: "XIAOMI", m: "15", st: 512, c: "Black", g: "Grade C+ | Marge (VM)", p: 480.0, q: 1 },
    { s: "R", b: "XIAOMI", m: "15T", st: 256, c: "Black", g: "Grade A | Classique (non marge)", p: 423.0, q: 32 },
    { s: "F", b: "XIAOMI", m: "15T", st: 256, c: "Black", g: "Grade A | Marge (VM)", p: 327.0, q: 1 },
    { s: "F", b: "XIAOMI", m: "REDMI 13", st: 128, c: "Blue", g: "Grade AB | Marge (VM)", p: 88.0, q: 1 },
    { s: "F", b: "XIAOMI", m: "REDMI 13", st: 256, c: "Blue", g: "Grade AB | Marge (VM)", p: 99.0, q: 1 },
    { s: "D", b: "XIAOMI", m: "REDMI 13C", st: 128, c: "Noir", g: "Grade A | Tva classique", p: 79.0, q: 3 },
    { s: "D", b: "XIAOMI", m: "REDMI 13C", st: 128, c: "Noir", g: "Grade C | Tva classique", p: 99.0, q: 1 },
    { s: "D", b: "XIAOMI", m: "REDMI 14C", st: 128, c: "Bleu", g: "Grade C | Tva sur marge", p: 88.0, q: 1 },
    { s: "F", b: "XIAOMI", m: "REDMI 14C", st: 128, c: "Blue", g: "Grade BC | Classique (non marge)", p: 60.0, q: 1 },
    { s: "F", b: "XIAOMI", m: "REDMI 14C", st: 128, c: "Blue", g: "Grade BC | Marge (VM)", p: 66.0, q: 1 },
    { s: "F", b: "XIAOMI", m: "REDMI 15C", st: 128, c: "Black", g: "Grade AB | Classique (non marge)", p: 70.0, q: 1 },
    { s: "D", b: "XIAOMI", m: "REDMI A3", st: 64, c: "Noir", g: "Neuf | Tva classique", p: 86.0, q: 10 },
    { s: "D", b: "XIAOMI", m: "REDMI A3", st: 128, c: "Noir", g: "Neuf | Tva classique", p: 97.0, q: 10 },
    { s: "D", b: "XIAOMI", m: "REDMI A5", st: 64, c: "Noir", g: "Neuf | Tva sur marge", p: 87.0, q: 10 },
    { s: "D", b: "XIAOMI", m: "REDMI NOTE 13", st: 128, c: "Bleu", g: "Grade C | Tva sur marge", p: 100.0, q: 1 },
    { s: "F", b: "XIAOMI", m: "REDMI NOTE 13", st: 128, c: "Blue", g: "Grade C | Marge (VM)", p: 77.0, q: 1 },
    { s: "F", b: "XIAOMI", m: "REDMI NOTE 13", st: 128, c: "Blue", g: "Grade B | Marge (VM)", p: 99.0, q: 1 },
    { s: "F", b: "XIAOMI", m: "REDMI NOTE 13", st: 256, c: "Green", g: "Grade C | Classique (non marge)", p: 95.0, q: 1 },
    { s: "F", b: "XIAOMI", m: "REDMI NOTE 13", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 100.0, q: 1 },
    { s: "R", b: "XIAOMI", m: "REDMI NOTE 14 PRO", st: 256, c: "Black", g: "Grade B | Classique (non marge)", p: 234.0, q: 55 },
    { s: "R", b: "XIAOMI", m: "REDMI NOTE 14 PRO", st: 256, c: "Black", g: "Grade B | Marge (VM)", p: 262.08, q: 55 },
    { s: "F", b: "XIAOMI", m: "REDMI NOTE 14 PRO", st: 256, c: "Black", g: "Grade A | Classique (non marge)", p: 125.0, q: 2 },
    { s: "F", b: "XIAOMI", m: "REDMI NOTE 14 PRO", st: 256, c: "Green", g: "Grade C+ | Marge (VM)", p: 153.0, q: 1 },
];
// FOURNISSEURS_AFFAIRES_CLASSIQUE / FOURNISSEURS_AFFAIRES_MARGE : "Meilleures affaires" séparées par régime de
// TVA (ajouté 09/07, demande manager "meilleur affaire tva classique meilleur affaire tva sur marge") — au lieu
// d'une seule liste qui prenait le meilleur prix tous régimes confondus, on calcule maintenant 2 classements
// INDÉPENDANTS : le meilleur prix top-grade parmi les offres en TVA classique uniquement, et le meilleur prix
// top-grade parmi les offres en TVA sur marge uniquement, chacun comparé à notre prix de vente moyen.
// FOURNISSEURS_ECART_TVA : pour les modèles où les DEUX régimes existent chez au moins un fournisseur, écart
// entre le meilleur prix HT classique et le meilleur prix HT marge. Répond à "qui calcule la différence" : ce
// calcul est fait ici automatiquement à partir des offres réelles des 3 fournisseurs — ce n'est PAS un calcul
// fiscal (les 2 régimes ont des bases de TVA différentes, cf. art. 297 A du CGI expliqué plus haut), juste un
// écart de PRIX HT AFFICHÉ entre les 2 catégories, à vérifier avec un comptable avant toute décision d'achat.
const FOURNISSEURS_AFFAIRES_CLASSIQUE = [
    { brand: "APPLE", modele: "IPHONE 17 PRO", nVentes: 4, prixVenteMoyen: 1222.99, prixFournisseur: 980.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Blue, Orange, Silver", stockDispo: 8, margeEstimee: 242.99 },
    { brand: "APPLE", modele: "IPHONE 17", nVentes: 2, prixVenteMoyen: 873.32, prixFournisseur: 675.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Blue, Green, Purple, White", stockDispo: 20, margeEstimee: 198.32 },
    { brand: "APPLE", modele: "IPHONE 15 PRO", nVentes: 11, prixVenteMoyen: 589.08, prixFournisseur: 460.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Blue, Grey, White", stockDispo: 555, margeEstimee: 129.08 },
    { brand: "APPLE", modele: "IPHONE 16 PRO MAX", nVentes: 7, prixVenteMoyen: 854.28, prixFournisseur: 749.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Grey, White, Yellow", stockDispo: 168, margeEstimee: 105.28 },
    { brand: "APPLE", modele: "IPHONE 16", nVentes: 9, prixVenteMoyen: 643.88, prixFournisseur: 549.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Blue, Pink", stockDispo: 234, margeEstimee: 94.88 },
    { brand: "XIAOMI", modele: "REDMI NOTE 14 PRO", nVentes: 1, prixVenteMoyen: 209.99, prixFournisseur: 125.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black", stockDispo: 2, margeEstimee: 84.99 },
    { brand: "APPLE", modele: "IPHONE 14", nVentes: 11, prixVenteMoyen: 361.99, prixFournisseur: 280.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Blue, Purple, Red, White, Yellow", stockDispo: 475, margeEstimee: 81.99 },
    { brand: "APPLE", modele: "IPHONE 16E", nVentes: 2, prixVenteMoyen: 482.49, prixFournisseur: 410.0, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", couleurs: "Black, White", stockDispo: 23, margeEstimee: 72.49 },
    { brand: "APPLE", modele: "IPHONE 15", nVentes: 10, prixVenteMoyen: 467.49, prixFournisseur: 399.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Blue, Green, Pink", stockDispo: 3958, margeEstimee: 68.49 },
    { brand: "SAMSUNG", modele: "GALAXY A52S", nVentes: 1, prixVenteMoyen: 139.99, prixFournisseur: 77.0, source: "DIPLI", gradeTva: "Grade A | Tva classique", couleurs: "Noir", stockDispo: 2, margeEstimee: 62.99 },
    { brand: "APPLE", modele: "IPHONE 12 MINI", nVentes: 3, prixVenteMoyen: 203.32, prixFournisseur: 141.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Blue, Green, Red, White", stockDispo: 6, margeEstimee: 62.32 },
    { brand: "APPLE", modele: "IPHONE AIR", nVentes: 1, prixVenteMoyen: 721.0, prixFournisseur: 661.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Blue, Gold, White", stockDispo: 13, margeEstimee: 60.0 },
    { brand: "APPLE", modele: "IPHONE 11 PRO", nVentes: 5, prixVenteMoyen: 179.99, prixFournisseur: 120.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Gold, Green", stockDispo: 2, margeEstimee: 59.99 },
    { brand: "APPLE", modele: "IPHONE 14 PLUS", nVentes: 5, prixVenteMoyen: 383.95, prixFournisseur: 324.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Purple, Red, White, Yellow", stockDispo: 61, margeEstimee: 59.95 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, prixVenteMoyen: 109.16, prixFournisseur: 57.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Red, White", stockDispo: 1159, margeEstimee: 52.16 },
    { brand: "APPLE", modele: "IPHONE 15 PRO MAX", nVentes: 8, prixVenteMoyen: 629.55, prixFournisseur: 578.0, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", couleurs: "Blue, Grey", stockDispo: 8, margeEstimee: 51.55 },
    { brand: "APPLE", modele: "IPHONE 12", nVentes: 15, prixVenteMoyen: 212.49, prixFournisseur: 163.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Green, Purple, Red, White", stockDispo: 42, margeEstimee: 49.49 },
    { brand: "XIAOMI", modele: "15", nVentes: 1, prixVenteMoyen: 469.99, prixFournisseur: 424.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Green", stockDispo: 3, margeEstimee: 45.99 },
    { brand: "APPLE", modele: "IPHONE 14 PRO", nVentes: 14, prixVenteMoyen: 475.05, prixFournisseur: 433.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Gold, Purple, Silver", stockDispo: 6, margeEstimee: 42.05 },
    { brand: "APPLE", modele: "IPHONE XS MAX", nVentes: 1, prixVenteMoyen: 167.49, prixFournisseur: 130.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Gold, Grey", stockDispo: 3, margeEstimee: 37.49 },
    { brand: "APPLE", modele: "IPHONE 16 PRO", nVentes: 5, prixVenteMoyen: 786.99, prixFournisseur: 750.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Beige, Grey, White", stockDispo: 19, margeEstimee: 36.99 },
    { brand: "APPLE", modele: "IPHONE 13 PRO", nVentes: 6, prixVenteMoyen: 397.85, prixFournisseur: 365.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Blue, Gold, Graphite, Green", stockDispo: 4, margeEstimee: 32.85 },
    { brand: "APPLE", modele: "IPHONE 14 PRO MAX", nVentes: 10, prixVenteMoyen: 546.39, prixFournisseur: 519.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black", stockDispo: 87, margeEstimee: 27.39 },
    { brand: "APPLE", modele: "IPHONE 13 MINI", nVentes: 1, prixVenteMoyen: 271.66, prixFournisseur: 248.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Pink, Red, White", stockDispo: 20, margeEstimee: 23.66 },
    { brand: "APPLE", modele: "IPHONE 13 PRO MAX", nVentes: 14, prixVenteMoyen: 421.82, prixFournisseur: 399.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black", stockDispo: 308, margeEstimee: 22.82 },
    { brand: "APPLE", modele: "IPHONE 11", nVentes: 19, prixVenteMoyen: 168.11, prixFournisseur: 146.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Green, Purple, Red", stockDispo: 128, margeEstimee: 22.11 },
    { brand: "APPLE", modele: "IPHONE 13", nVentes: 20, prixVenteMoyen: 284.92, prixFournisseur: 263.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Blue, Green, Pink, Red, White", stockDispo: 167, margeEstimee: 21.92 },
    { brand: "SAMSUNG", modele: "GALAXY S23 FE", nVentes: 3, prixVenteMoyen: 259.99, prixFournisseur: 239.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black", stockDispo: 206, margeEstimee: 20.99 },
    { brand: "XIAOMI", modele: "REDMI 13C", nVentes: 1, prixVenteMoyen: 99.99, prixFournisseur: 79.0, source: "DIPLI", gradeTva: "Grade A | Tva classique", couleurs: "Noir", stockDispo: 3, margeEstimee: 20.99 },
    { brand: "SAMSUNG", modele: "GALAXY A32", nVentes: 4, prixVenteMoyen: 124.68, prixFournisseur: 109.0, source: "DIPLI", gradeTva: "Grade A | Tva classique", couleurs: "Noir", stockDispo: 15, margeEstimee: 15.68 },
    { brand: "APPLE", modele: "IPHONE 15 PLUS", nVentes: 5, prixVenteMoyen: 489.99, prixFournisseur: 475.0, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", couleurs: "Black, Pink", stockDispo: 4, margeEstimee: 14.99 },
    { brand: "SAMSUNG", modele: "GALAXY A14", nVentes: 4, prixVenteMoyen: 109.99, prixFournisseur: 99.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black", stockDispo: 32, margeEstimee: 10.99 },
    { brand: "APPLE", modele: "IPHONE 8", nVentes: 1, prixVenteMoyen: 89.99, prixFournisseur: 85.0, source: "FOXWAY", gradeTva: "Grade A | Classique (non marge)", couleurs: "Gold, Grey, Silver", stockDispo: 8, margeEstimee: 4.99 },
    { brand: "XIAOMI", modele: "REDMI A3", nVentes: 1, prixVenteMoyen: 89.99, prixFournisseur: 86.0, source: "DIPLI", gradeTva: "Neuf | Tva classique", couleurs: "Noir", stockDispo: 20, margeEstimee: 3.99 },
    { brand: "GOOGLE", modele: "PIXEL 6", nVentes: 2, prixVenteMoyen: 162.49, prixFournisseur: 160.0, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", couleurs: "Black", stockDispo: 1, margeEstimee: 2.49 },
    { brand: "SAMSUNG", modele: "GALAXY S24", nVentes: 1, prixVenteMoyen: 330.0, prixFournisseur: 349.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black, Purple", stockDispo: 98, margeEstimee: -19.0 },
    { brand: "SAMSUNG", modele: "GALAXY Z FOLD6", nVentes: 1, prixVenteMoyen: 734.99, prixFournisseur: 756.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Grey", stockDispo: 349, margeEstimee: -21.01 },
    { brand: "XIAOMI", modele: "13T", nVentes: 2, prixVenteMoyen: 195.0, prixFournisseur: 225.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black", stockDispo: 77, margeEstimee: -30.0 },
    { brand: "XIAOMI", modele: "15T", nVentes: 1, prixVenteMoyen: 339.99, prixFournisseur: 423.0, source: "RECOMMERCE", gradeTva: "Grade A | Classique (non marge)", couleurs: "Black", stockDispo: 32, margeEstimee: -83.01 },
    { brand: "APPLE", modele: "IPHONE 17 PRO MAX", nVentes: 4, prixVenteMoyen: 1316.24, prixFournisseur: 1485.0, source: "FOXWAY", gradeTva: "Grade A+ | Classique (non marge)", couleurs: "Blue, Orange, Silver", stockDispo: 8, margeEstimee: -168.76 },
];
const FOURNISSEURS_AFFAIRES_MARGE = [
    { brand: "APPLE", modele: "IPHONE 17", nVentes: 2, prixVenteMoyen: 873.32, prixFournisseur: 736.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "Black, Blue, Green, Purple", stockDispo: 5, margeEstimee: 137.32 },
    { brand: "APPLE", modele: "IPHONE AIR", nVentes: 1, prixVenteMoyen: 721.0, prixFournisseur: 627.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "Black", stockDispo: 2, margeEstimee: 94.0 },
    { brand: "APPLE", modele: "IPHONE 14", nVentes: 11, prixVenteMoyen: 361.99, prixFournisseur: 298.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "Blue, Purple, Red, White, Yellow", stockDispo: 123, margeEstimee: 63.99 },
    { brand: "APPLE", modele: "IPHONE 15 PLUS", nVentes: 5, prixVenteMoyen: 489.99, prixFournisseur: 429.0, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", couleurs: "Black", stockDispo: 1, margeEstimee: 60.99 },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, prixVenteMoyen: 109.16, prixFournisseur: 62.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "Black, Red, White", stockDispo: 12, margeEstimee: 47.16 },
    { brand: "APPLE", modele: "IPHONE 16", nVentes: 9, prixVenteMoyen: 643.88, prixFournisseur: 619.0, source: "RECOMMERCE", gradeTva: "Grade A | Marge (VM)", couleurs: "Blue, Pink", stockDispo: 107, margeEstimee: 24.88 },
    { brand: "APPLE", modele: "IPHONE 14 PLUS", nVentes: 5, prixVenteMoyen: 383.95, prixFournisseur: 361.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "Purple, Red, White, Yellow", stockDispo: 11, margeEstimee: 22.95 },
    { brand: "APPLE", modele: "IPHONE 15", nVentes: 10, prixVenteMoyen: 467.49, prixFournisseur: 449.0, source: "RECOMMERCE", gradeTva: "Grade A | Marge (VM)", couleurs: "Black, Blue, Green, Pink", stockDispo: 1716, margeEstimee: 18.49 },
    { brand: "APPLE", modele: "IPHONE 12", nVentes: 15, prixVenteMoyen: 212.49, prixFournisseur: 197.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "Green, White", stockDispo: 3, margeEstimee: 15.49 },
    { brand: "APPLE", modele: "IPHONE 16 PRO MAX", nVentes: 7, prixVenteMoyen: 854.28, prixFournisseur: 840.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "Beige, Grey", stockDispo: 4, margeEstimee: 14.28 },
    { brand: "XIAOMI", modele: "15T", nVentes: 1, prixVenteMoyen: 339.99, prixFournisseur: 327.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "Black", stockDispo: 1, margeEstimee: 12.99 },
    { brand: "XIAOMI", modele: "REDMI A5", nVentes: 1, prixVenteMoyen: 99.99, prixFournisseur: 87.0, source: "DIPLI", gradeTva: "Neuf | Tva sur marge", couleurs: "Noir", stockDispo: 10, margeEstimee: 12.99 },
    { brand: "APPLE", modele: "IPHONE 15 PRO", nVentes: 11, prixVenteMoyen: 589.08, prixFournisseur: 580.0, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", couleurs: "Grey", stockDispo: 5, margeEstimee: 9.08 },
    { brand: "APPLE", modele: "IPHONE 14 PRO", nVentes: 14, prixVenteMoyen: 475.05, prixFournisseur: 473.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "Black, Gold, Silver", stockDispo: 12, margeEstimee: 2.05 },
    { brand: "APPLE", modele: "IPHONE 13 PRO", nVentes: 6, prixVenteMoyen: 397.85, prixFournisseur: 398.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "Blue, Graphite", stockDispo: 2, margeEstimee: -0.15 },
    { brand: "APPLE", modele: "IPHONE 13 MINI", nVentes: 1, prixVenteMoyen: 271.66, prixFournisseur: 277.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "Pink, White", stockDispo: 10, margeEstimee: -5.34 },
    { brand: "APPLE", modele: "IPHONE 11", nVentes: 19, prixVenteMoyen: 168.11, prixFournisseur: 175.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "Purple", stockDispo: 1, margeEstimee: -6.89 },
    { brand: "APPLE", modele: "IPHONE 8", nVentes: 1, prixVenteMoyen: 89.99, prixFournisseur: 98.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "Gold, Grey", stockDispo: 2, margeEstimee: -8.01 },
    { brand: "APPLE", modele: "IPHONE 13", nVentes: 20, prixVenteMoyen: 284.92, prixFournisseur: 295.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "Black, Blue, Green, Pink, Red, White", stockDispo: 245, margeEstimee: -10.08 },
    { brand: "XIAOMI", modele: "15", nVentes: 1, prixVenteMoyen: 469.99, prixFournisseur: 491.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "Black", stockDispo: 3, margeEstimee: -21.01 },
    { brand: "APPLE", modele: "IPHONE 16 PRO", nVentes: 5, prixVenteMoyen: 786.99, prixFournisseur: 818.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "Beige, Grey, White", stockDispo: 5, margeEstimee: -31.01 },
    { brand: "APPLE", modele: "IPHONE 16E", nVentes: 2, prixVenteMoyen: 482.49, prixFournisseur: 524.0, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", couleurs: "Black", stockDispo: 1, margeEstimee: -41.51 },
    { brand: "APPLE", modele: "IPHONE 12 MINI", nVentes: 3, prixVenteMoyen: 203.32, prixFournisseur: 246.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "Green", stockDispo: 1, margeEstimee: -42.68 },
    { brand: "SAMSUNG", modele: "GALAXY S23 FE", nVentes: 3, prixVenteMoyen: 259.99, prixFournisseur: 309.0, source: "RECOMMERCE", gradeTva: "Grade A | Marge (VM)", couleurs: "Black, Green", stockDispo: 401, margeEstimee: -49.01 },
    { brand: "XIAOMI", modele: "13T", nVentes: 2, prixVenteMoyen: 195.0, prixFournisseur: 252.0, source: "RECOMMERCE", gradeTva: "Grade A | Marge (VM)", couleurs: "Black", stockDispo: 31, margeEstimee: -57.0 },
    { brand: "SAMSUNG", modele: "GALAXY S23", nVentes: 4, prixVenteMoyen: 297.49, prixFournisseur: 359.0, source: "RECOMMERCE", gradeTva: "Grade A | Marge (VM)", couleurs: "Black, Green, Purple", stockDispo: 184, margeEstimee: -61.51 },
    { brand: "SAMSUNG", modele: "GALAXY S24", nVentes: 1, prixVenteMoyen: 330.0, prixFournisseur: 399.0, source: "RECOMMERCE", gradeTva: "Grade A | Marge (VM)", couleurs: "Black, Grey, Purple, Yellow", stockDispo: 689, margeEstimee: -69.0 },
    { brand: "GOOGLE", modele: "PIXEL 7 PRO", nVentes: 1, prixVenteMoyen: 188.99, prixFournisseur: 262.0, source: "FOXWAY", gradeTva: "Grade A | Marge (VM)", couleurs: "White", stockDispo: 1, margeEstimee: -73.01 },
    { brand: "APPLE", modele: "IPHONE XS MAX", nVentes: 1, prixVenteMoyen: 167.49, prixFournisseur: 251.0, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", couleurs: "Grey", stockDispo: 1, margeEstimee: -83.51 },
    { brand: "APPLE", modele: "IPHONE 17 PRO MAX", nVentes: 4, prixVenteMoyen: 1316.24, prixFournisseur: 2001.0, source: "FOXWAY", gradeTva: "Grade A+ | Marge (VM)", couleurs: "Blue", stockDispo: 1, margeEstimee: -684.76 },
];
const FOURNISSEURS_ECART_TVA = [
    { brand: "APPLE", modele: "IPHONE 16 PRO MAX", nVentes: 7, prixClassique: 669.0, sourceClassique: "RECOMMERCE", gradeClassique: "Grade B", prixMarge: 818.0, sourceMarge: "FOXWAY", gradeMarge: "Grade B", ecart: -149.0, moinsCher: "TVA classique" },
    { brand: "XIAOMI", modele: "13T", nVentes: 2, prixClassique: 87.0, sourceClassique: "DIPLI", gradeClassique: "Grade B", prixMarge: 231.84, sourceMarge: "RECOMMERCE", gradeMarge: "Grade B", ecart: -144.84, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 12 PRO MAX", nVentes: 4, prixClassique: 319.0, sourceClassique: "RECOMMERCE", gradeClassique: "Grade B", prixMarge: 186.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C", ecart: 133.0, moinsCher: "TVA marge" },
    { brand: "APPLE", modele: "IPHONE 17 PRO MAX", nVentes: 4, prixClassique: 1070.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C", prixMarge: 1199.0, sourceMarge: "FOXWAY", gradeMarge: "Grade B", ecart: -129.0, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 15 PRO", nVentes: 11, prixClassique: 435.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C+", prixMarge: 539.0, sourceMarge: "RECOMMERCE", gradeMarge: "Grade B", ecart: -104.0, moinsCher: "TVA classique" },
    { brand: "XIAOMI", modele: "15T", nVentes: 1, prixClassique: 423.0, sourceClassique: "RECOMMERCE", gradeClassique: "Grade A", prixMarge: 327.0, sourceMarge: "FOXWAY", gradeMarge: "Grade A", ecart: 96.0, moinsCher: "TVA marge" },
    { brand: "XIAOMI", modele: "15", nVentes: 1, prixClassique: 362.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C+", prixMarge: 448.0, sourceMarge: "FOXWAY", gradeMarge: "Grade B", ecart: -86.0, moinsCher: "TVA classique" },
    { brand: "HUAWEI", modele: "P20 LITE", nVentes: 1, prixClassique: 35.0, sourceClassique: "FOXWAY", gradeClassique: "Grade BC", prixMarge: 113.0, sourceMarge: "DIPLI", gradeMarge: "Grade C", ecart: -78.0, moinsCher: "TVA classique" },
    { brand: "SAMSUNG", modele: "GALAXY S21 FE", nVentes: 1, prixClassique: 100.82, sourceClassique: "DIPLI", gradeClassique: "Grade C", prixMarge: 175.84, sourceMarge: "RECOMMERCE", gradeMarge: "Grade B", ecart: -75.02, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 15 PLUS", nVentes: 5, prixClassique: 355.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C", prixMarge: 429.0, sourceMarge: "FOXWAY", gradeMarge: "Grade A+", ecart: -74.0, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 13 PRO", nVentes: 6, prixClassique: 250.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C", prixMarge: 322.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C+", ecart: -72.0, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 17", nVentes: 2, prixClassique: 675.0, sourceClassique: "FOXWAY", gradeClassique: "Grade A", prixMarge: 736.0, sourceMarge: "FOXWAY", gradeMarge: "Grade A", ecart: -61.0, moinsCher: "TVA classique" },
    { brand: "SAMSUNG", modele: "GALAXY S23 FE", nVentes: 3, prixClassique: 219.0, sourceClassique: "RECOMMERCE", gradeClassique: "Grade B", prixMarge: 279.0, sourceMarge: "RECOMMERCE", gradeMarge: "Grade B", ecart: -60.0, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 14 PRO", nVentes: 14, prixClassique: 280.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C", prixMarge: 338.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C", ecart: -58.0, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 16", nVentes: 9, prixClassique: 498.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C", prixMarge: 556.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C+", ecart: -58.0, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 13 PRO MAX", nVentes: 14, prixClassique: 300.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C+", prixMarge: 355.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C", ecart: -55.0, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE AIR", nVentes: 1, prixClassique: 560.0, sourceClassique: "FOXWAY", gradeClassique: "Grade B", prixMarge: 611.0, sourceMarge: "FOXWAY", gradeMarge: "Grade B", ecart: -51.0, moinsCher: "TVA classique" },
    { brand: "SAMSUNG", modele: "GALAXY S22", nVentes: 1, prixClassique: 229.0, sourceClassique: "RECOMMERCE", gradeClassique: "Grade B", prixMarge: 179.0, sourceMarge: "RECOMMERCE", gradeMarge: "Grade B", ecart: 50.0, moinsCher: "TVA marge" },
    { brand: "APPLE", modele: "IPHONE 15 PRO MAX", nVentes: 8, prixClassique: 540.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C", prixMarge: 589.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C+", ecart: -49.0, moinsCher: "TVA classique" },
    { brand: "SAMSUNG", modele: "GALAXY S22 ULTRA", nVentes: 2, prixClassique: 359.0, sourceClassique: "RECOMMERCE", gradeClassique: "Grade B", prixMarge: 402.08, sourceMarge: "RECOMMERCE", gradeMarge: "Grade B", ecart: -43.08, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 13", nVentes: 20, prixClassique: 163.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C", prixMarge: 202.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C", ecart: -39.0, moinsCher: "TVA classique" },
    { brand: "GOOGLE", modele: "PIXEL 6", nVentes: 2, prixClassique: 130.0, sourceClassique: "FOXWAY", gradeClassique: "Grade B", prixMarge: 93.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C+", ecart: 37.0, moinsCher: "TVA marge" },
    { brand: "APPLE", modele: "IPHONE 16 PRO", nVentes: 5, prixClassique: 630.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C+", prixMarge: 665.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C", ecart: -35.0, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 16E", nVentes: 2, prixClassique: 388.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C", prixMarge: 423.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C", ecart: -35.0, moinsCher: "TVA classique" },
    { brand: "SAMSUNG", modele: "GALAXY S23", nVentes: 4, prixClassique: 289.0, sourceClassique: "RECOMMERCE", gradeClassique: "Grade B", prixMarge: 319.0, sourceMarge: "RECOMMERCE", gradeMarge: "Grade B", ecart: -30.0, moinsCher: "TVA classique" },
    { brand: "SAMSUNG", modele: "GALAXY S24", nVentes: 1, prixClassique: 329.0, sourceClassique: "RECOMMERCE", gradeClassique: "Grade B", prixMarge: 359.0, sourceMarge: "RECOMMERCE", gradeMarge: "Grade B", ecart: -30.0, moinsCher: "TVA classique" },
    { brand: "HONOR", modele: "90 LITE", nVentes: 1, prixClassique: 85.0, sourceClassique: "FOXWAY", gradeClassique: "Grade BC", prixMarge: 115.0, sourceMarge: "FOXWAY", gradeMarge: "Grade AB", ecart: -30.0, moinsCher: "TVA classique" },
    { brand: "XIAOMI", modele: "REDMI NOTE 14 PRO", nVentes: 1, prixClassique: 125.0, sourceClassique: "FOXWAY", gradeClassique: "Grade A", prixMarge: 153.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C+", ecart: -28.0, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 14 PRO MAX", nVentes: 10, prixClassique: 350.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C", prixMarge: 377.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C+", ecart: -27.0, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE SE", nVentes: 6, prixClassique: 25.0, sourceClassique: "FOXWAY", gradeClassique: "Grade BC", prixMarge: 50.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C", ecart: -25.0, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE X", nVentes: 2, prixClassique: 65.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C", prixMarge: 88.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C+", ecart: -23.0, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 11 PRO MAX", nVentes: 1, prixClassique: 125.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C", prixMarge: 148.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C+", ecart: -23.0, moinsCher: "TVA classique" },
    { brand: "SAMSUNG", modele: "GALAXY A54", nVentes: 2, prixClassique: 189.0, sourceClassique: "RECOMMERCE", gradeClassique: "Grade B", prixMarge: 211.68, sourceMarge: "RECOMMERCE", gradeMarge: "Grade B", ecart: -22.68, moinsCher: "TVA classique" },
    { brand: "SAMSUNG", modele: "GALAXY S21", nVentes: 4, prixClassique: 162.0, sourceClassique: "RECOMMERCE", gradeClassique: "Grade B", prixMarge: 181.44, sourceMarge: "RECOMMERCE", gradeMarge: "Grade B", ecart: -19.44, moinsCher: "TVA classique" },
    { brand: "XIAOMI", modele: "REDMI NOTE 13", nVentes: 1, prixClassique: 95.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C", prixMarge: 77.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C", ecart: 18.0, moinsCher: "TVA marge" },
    { brand: "SAMSUNG", modele: "GALAXY A53", nVentes: 3, prixClassique: 135.0, sourceClassique: "RECOMMERCE", gradeClassique: "Grade B", prixMarge: 151.2, sourceMarge: "RECOMMERCE", gradeMarge: "Grade B", ecart: -16.2, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 15", nVentes: 10, prixClassique: 350.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C", prixMarge: 366.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C", ecart: -16.0, moinsCher: "TVA classique" },
    { brand: "SAMSUNG", modele: "GALAXY A34", nVentes: 3, prixClassique: 99.0, sourceClassique: "DIPLI", gradeClassique: "Grade C", prixMarge: 84.0, sourceMarge: "DIPLI", gradeMarge: "Grade C", ecart: 15.0, moinsCher: "TVA marge" },
    { brand: "SAMSUNG", modele: "GALAXY A23", nVentes: 2, prixClassique: 89.0, sourceClassique: "DIPLI", gradeClassique: "Grade C", prixMarge: 77.0, sourceMarge: "DIPLI", gradeMarge: "Grade C", ecart: 12.0, moinsCher: "TVA marge" },
    { brand: "SAMSUNG", modele: "GALAXY A50", nVentes: 2, prixClassique: 82.0, sourceClassique: "DIPLI", gradeClassique: "Grade C", prixMarge: 94.0, sourceMarge: "DIPLI", gradeMarge: "Grade C", ecart: -12.0, moinsCher: "TVA classique" },
    { brand: "HONOR", modele: "200 SMART", nVentes: 2, prixClassique: 100.0, sourceClassique: "DIPLI", gradeClassique: "Grade C", prixMarge: 88.0, sourceMarge: "FOXWAY", gradeMarge: "Grade BC", ecart: 12.0, moinsCher: "TVA marge" },
    { brand: "APPLE", modele: "IPHONE XR", nVentes: 5, prixClassique: 75.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C+", prixMarge: 64.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C+", ecart: 11.0, moinsCher: "TVA marge" },
    { brand: "APPLE", modele: "IPHONE XS MAX", nVentes: 1, prixClassique: 110.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C", prixMarge: 99.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C", ecart: 11.0, moinsCher: "TVA marge" },
    { brand: "SAMSUNG", modele: "GALAXY A14", nVentes: 4, prixClassique: 81.0, sourceClassique: "RECOMMERCE", gradeClassique: "Grade B", prixMarge: 90.72, sourceMarge: "RECOMMERCE", gradeMarge: "Grade B", ecart: -9.72, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 12 MINI", nVentes: 3, prixClassique: 100.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C", prixMarge: 109.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C", ecart: -9.0, moinsCher: "TVA classique" },
    { brand: "HUAWEI", modele: "MATE 20 PRO", nVentes: 1, prixClassique: 95.0, sourceClassique: "FOXWAY", gradeClassique: "Grade BC", prixMarge: 104.0, sourceMarge: "FOXWAY", gradeMarge: "Grade BC", ecart: -9.0, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 11", nVentes: 19, prixClassique: 95.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C", prixMarge: 88.0, sourceMarge: "DIPLI", gradeMarge: "Grade C", ecart: 7.0, moinsCher: "TVA marge" },
    { brand: "APPLE", modele: "IPHONE 14 PLUS", nVentes: 5, prixClassique: 285.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C+", prixMarge: 278.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C+", ecart: 7.0, moinsCher: "TVA marge" },
    { brand: "SAMSUNG", modele: "GALAXY A40", nVentes: 2, prixClassique: 93.0, sourceClassique: "DIPLI", gradeClassique: "Grade B", prixMarge: 100.0, sourceMarge: "DIPLI", gradeMarge: "Grade B", ecart: -7.0, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 11 PRO", nVentes: 5, prixClassique: 115.0, sourceClassique: "FOXWAY", gradeClassique: "Grade B", prixMarge: 109.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C", ecart: 6.0, moinsCher: "TVA marge" },
    { brand: "SAMSUNG", modele: "GALAXY A32", nVentes: 4, prixClassique: 82.0, sourceClassique: "DIPLI", gradeClassique: "Grade C", prixMarge: 88.0, sourceMarge: "DIPLI", gradeMarge: "Grade C", ecart: -6.0, moinsCher: "TVA classique" },
    { brand: "XIAOMI", modele: "REDMI 14C", nVentes: 4, prixClassique: 60.0, sourceClassique: "FOXWAY", gradeClassique: "Grade BC", prixMarge: 66.0, sourceMarge: "FOXWAY", gradeMarge: "Grade BC", ecart: -6.0, moinsCher: "TVA classique" },
    { brand: "SAMSUNG", modele: "GALAXY A13", nVentes: 1, prixClassique: 82.0, sourceClassique: "DIPLI", gradeClassique: "Grade C", prixMarge: 88.0, sourceMarge: "DIPLI", gradeMarge: "Grade C", ecart: -6.0, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 8", nVentes: 1, prixClassique: 50.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C", prixMarge: 55.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C", ecart: -5.0, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 12", nVentes: 15, prixClassique: 105.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C", prixMarge: 108.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C", ecart: -3.0, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 7", nVentes: 1, prixClassique: 39.0, sourceClassique: "FOXWAY", gradeClassique: "Grade BC", prixMarge: 42.0, sourceMarge: "FOXWAY", gradeMarge: "Grade AB", ecart: -3.0, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 14", nVentes: 11, prixClassique: 230.0, sourceClassique: "FOXWAY", gradeClassique: "Grade B", prixMarge: 229.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C", ecart: 1.0, moinsCher: "TVA marge" },
    { brand: "APPLE", modele: "IPHONE 12 PRO", nVentes: 8, prixClassique: 160.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C", prixMarge: 159.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C", ecart: 1.0, moinsCher: "TVA marge" },
    { brand: "SAMSUNG", modele: "GALAXY A20E", nVentes: 5, prixClassique: 93.0, sourceClassique: "DIPLI", gradeClassique: "Grade B", prixMarge: 94.0, sourceMarge: "DIPLI", gradeMarge: "Grade B", ecart: -1.0, moinsCher: "TVA classique" },
    { brand: "APPLE", modele: "IPHONE 13 MINI", nVentes: 1, prixClassique: 165.0, sourceClassique: "FOXWAY", gradeClassique: "Grade C+", prixMarge: 164.0, sourceMarge: "FOXWAY", gradeMarge: "Grade C", ecart: 1.0, moinsCher: "TVA marge" },
];
// Seuils officiels famille TLCE (formation manager EasyCash, fiche "Gestion de stock") :
// Corrigé 01/07 (seuils donnés par le manager) : Côte anticipation 15j (préparer/vérifier) · Côte accélération 30j (baisser le prix) · Côte alerte 60j (vieux stock)
const tlceStatut = j => j >= 60 ? "VIEUX" : j >= 30 ? "BAISSE" : j >= 15 ? "ANTICIPATION" : "OK";
// Corrigé 01/07 : "jours en rayon" était un chiffre figé (calculé une fois au moment de la photo du 26/06,
// jamais recalculé ensuite). Résultat : dès le lendemain de l'export, tous les compteurs étaient faux et le
// décalage grandissait chaque jour sans jamais se corriger. Maintenant recalculé à chaque ouverture de
// l'appli à partir de la vraie date d'achat (dateAchat "JJ/MM/AAAA") comparée à la date du jour.
function parseFR(dateStr) {
    const [j, m, a] = dateStr.split("/").map(Number);
    return new Date(a, m - 1, j);
}
function joursDepuisAchat(dateStr) {
    const ms = new Date().setHours(0, 0, 0, 0) - parseFR(dateStr).setHours(0, 0, 0, 0);
    return Math.max(0, Math.round(ms / 86400000));
}
// Pourcentage sans risque de "NaN%" (ajouté 03/07, suite au signalement du manager) — tout calcul de type
// Math.round(x/y*100) affiche "NaN%" dès que y vaut 0 ou n'est pas un nombre (ex: taux de retour d'un mois
// sans aucune vente, moyenne sur une liste filtrée vide…). Remplace ces divisions "à nu" par un résultat de
// repli propre (0%) plutôt qu'un calcul qui casse silencieusement l'affichage.
function pctSafe(num, den) {
    if (!den || !isFinite(den) || !isFinite(num))
        return 0;
    return Math.round((num / den) * 100);
}
// ── TRI GÉNÉRIQUE PAR COLONNE (ajouté 01/07) ──────────────────────────────────
// Clique sur un en-tête de colonne pour trier croissant/décroissant, sur n'importe quel tableau de l'appli
// (Mon Stock, Historique, Durée en rayon, Score). Gère les nombres, le texte, et les dates françaises
// ("JJ/MM/AAAA" ou "JJ/MM/AAAA HH:MM") de façon vraiment chronologique — un tri alphabétique brut du texte
// donnerait un ordre faux pour des dates (ex: "9/..." après "10/..." alphabétiquement).
function parseFRDateTime(str) {
    if (!str || typeof str !== "string")
        return null;
    const [datePart, timePart] = str.split(" ");
    const parts = datePart.split("/").map(Number);
    if (parts.length !== 3 || parts.some(isNaN))
        return null;
    const [j, m, a] = parts;
    let h = 0, mi = 0;
    if (timePart) {
        const t = timePart.split(":").map(Number);
        h = t[0] || 0;
        mi = t[1] || 0;
    }
    return new Date(a, m - 1, j, h, mi).getTime();
}
function triComparable(v) {
    if (v == null)
        return null;
    if (typeof v === "number")
        return v;
    if (typeof v === "string" && /^\d{2}\/\d{2}\/\d{4}/.test(v))
        return parseFRDateTime(v);
    return v;
}
// Recherche globale (ajoutée 02/07, à la demande du manager) : une seule barre de recherche qui couvre
// SKU/gencode, référence complète (donc la couleur, qui fait partie du texte de la référence, ex. "ARGENT"
// dans "APPLE IPHONE 17 PRO ARGENT"), numéro de série, grade (lettre A/B/C/D OU libellé complet "parfait
// état"/"bon état"/...), et la note qualité si elle existe. Utilisée à la fois dans Mon Stock, la Caisse
// rapide et l'Historique — mêmes règles de recherche partout, pour ne jamais avoir à se souvenir d'où
// chercher quoi. N'invente rien : ne fait que comparer le texte tapé aux vrais champs déjà connus du produit.
function matchesQuery(p, q) {
    const s = (q || "").trim().toLowerCase();
    if (!s)
        return true;
    if (p.ref && p.ref.toLowerCase().includes(s))
        return true;
    if (p.sku && String(p.sku).toLowerCase().includes(s))
        return true;
    if (p.gc && String(p.gc).includes(q.trim()))
        return true;
    if (p.serial && String(p.serial).toLowerCase().includes(s))
        return true;
    if (p.note && String(p.note).toLowerCase().includes(s))
        return true;
    if (p.motif && String(p.motif).toLowerCase().includes(s))
        return true;
    if (p.grade) {
        if (p.grade.toLowerCase() === s)
            return true;
        const gl = GRADES[p.grade];
        if (gl && gl.label.toLowerCase().includes(s))
            return true;
    }
    return false;
}
function sortRows(rows, key, dir) {
    if (!key)
        return rows;
    const mul = dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
        const va = triComparable(a[key]), vb = triComparable(b[key]);
        if (va == null && vb == null)
            return 0;
        if (va == null)
            return 1; // valeurs manquantes toujours en bas, quel que soit le sens du tri
        if (vb == null)
            return -1;
        if (typeof va === "string")
            return mul * va.localeCompare(vb, "fr");
        return mul * (va - vb);
    });
}
// Prochain état de tri au clic : nouvelle colonne → ascendant ; même colonne → inverse le sens.
function nextSort(current, key) {
    return { key, dir: current.key === key && current.dir === "asc" ? "desc" : "asc" };
}
function SortArrow({ active, dir }) {
    return React.createElement("span", { style: { marginLeft: 4, opacity: active ? 1 : 0.35, fontSize: 9 } }, active ? (dir === "asc" ? "▲" : "▼") : "⇅");
}
// Version pour en-têtes <th> (tableaux HTML classiques : Durée en rayon, Score)
function ThSort({ label, sortKey, sort, onSort }) {
    return React.createElement("th", { onClick: () => onSort(sortKey), title: "Trier par cette colonne", style: { padding: "8px 12px", textAlign: "left", fontSize: 10, color: WHITE, fontWeight: 800, textTransform: "uppercase", whiteSpace: "nowrap", cursor: "pointer", userSelect: "none" } },
        label,
        React.createElement(SortArrow, { active: sort.key === sortKey, dir: sort.dir }));
}
// Version pour en-têtes en grille CSS (Mon Stock, Historique)
function DivSort({ label, sortKey, sort, onSort }) {
    return React.createElement("div", { onClick: () => onSort(sortKey), title: "Trier par cette colonne", style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase", letterSpacing: "0.5px", cursor: "pointer", userSelect: "none" } },
        label,
        React.createElement(SortArrow, { active: sort.key === sortKey, dir: sort.dir }));
}
// Nombre de lignes affichées par page dans les grandes listes (Ventes, Retours, Historique, Gamme
// manquante) — ajouté 02/07 à la demande du manager pour rendre l'appli "plus pratique/propre/ludique" :
// remplace le vieux cutoff plat "150 premiers affichés" (mur de lignes d'un coup, illisible) par une
// vraie pagination Précédent/Suivant, avec un nombre de lignes raisonnable par écran.
const PAGE_SIZE = 25;
function Pagination({ page, setPage, total, pageSize = PAGE_SIZE }) {
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const p = Math.min(Math.max(1, page), pages);
    if (pages <= 1)
        return null;
    const from = (p - 1) * pageSize + 1, to = Math.min(total, p * pageSize);
    return React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "center", gap: 10, padding: "14px 16px", borderTop: "1px solid #F0F0F0" } },
        React.createElement("button", { onClick: () => setPage(Math.max(1, p - 1)), disabled: p <= 1, style: { background: p <= 1 ? "#F5F5F5" : "#F0F0F0", color: p <= 1 ? "#ccc" : "#444", border: "none", borderRadius: 8, padding: "7px 14px", fontSize: 12, fontWeight: 700, cursor: p <= 1 ? "default" : "pointer" } }, "\u2190 Pr\u00E9c\u00E9dent"),
        React.createElement("span", { style: { fontSize: 12, color: "#888", fontWeight: 600, whiteSpace: "nowrap" } },
            from,
            "\u2013",
            to,
            " sur ",
            total,
            " \u00B7 page ",
            p,
            "/",
            pages),
        React.createElement("button", { onClick: () => setPage(Math.min(pages, p + 1)), disabled: p >= pages, style: { background: p >= pages ? "#F5F5F5" : "#F0F0F0", color: p >= pages ? "#ccc" : "#444", border: "none", borderRadius: 8, padding: "7px 14px", fontSize: 12, fontWeight: 700, cursor: p >= pages ? "default" : "pointer" } }, "Suivant \u2192"));
}
// ── DÉLAI DE VENTE RÉEL (ajouté 02/07, à la demande du manager) ──────────────────────────────
// Pour chaque téléphone VENDU de l'historique, on connaît sa vraie date d'achat (via le gencode) ET sa
// vraie date de vente (transaction de caisse) : on peut donc calculer, sans rien inventer, combien de
// jours il a vraiment passé en rayon avant de partir. Contrairement à "jours en rayon" (Mon Stock), ce
// chiffre est figé pour toujours (les deux dates sont dans le passé), pas besoin de le recalculer en direct.
function joursEntre(dateAchatStr, venduLeStr) {
    const t1 = parseFR(dateAchatStr).getTime();
    const t2 = parseFRDateTime(venduLeStr);
    if (t1 == null || t2 == null)
        return null;
    return Math.max(0, Math.round((t2 - t1) / 86400000));
}
// Même grille TLCE (15/30/60j) que "Mon Stock", appliquée cette fois à un délai de vente déjà connu (pas
// une ancienneté en cours) : permet de repérer les téléphones qui ont fini par se vendre mais seulement
// après avoir traîné longtemps en rayon ("ancien stock vendu"), et pas seulement ceux encore en rayon.
const HISTORIQUE_ENRICHI = HISTORIQUE_VENDUS.map(p => {
    const joursAvantVente = p.statut === "VENDU" ? joursEntre(p.dateAchat, p.venduLe) : null;
    return { ...p, joursAvantVente, statutVente: joursAvantVente == null ? null : tlceStatut(joursAvantVente) };
});
// Réconciliation stock ↔ ventes réelles (02/07) : la photo de stock (Liste_des_produits_en_stock.pdf) a été
// exportée le 02/07/2026 au matin, avant toute transaction de caisse ce jour-là. En croisant CHAQUE gencode
// de cette photo avec le vrai journal des ventes (Liste_des_produits_vendus.pdf), aucun article de la photo
// n'a de vente réelle enregistrée après l'export : ce patch reste donc vide pour cette période, mais le
// mécanisme est conservé pour la prochaine mise à jour si un cas similaire réapparaît.
const VENTES_APRES_PHOTO = {};
// Enrichissement : SKU + n° de série + note qualité + jours/statut recalculés en direct (règle TLCE 15/30/60j)
const STOCK = STOCK_BASE.map(p => {
    const meta = SKU_META[p.gc] || { sku: "?", serial: "", note: "" };
    const jours = joursDepuisAchat(p.dateAchat);
    return { ...p, jours, statut: tlceStatut(jours), sku: meta.sku, serial: meta.serial, note: meta.note, venduLe: VENTES_APRES_PHOTO[p.gc] || null };
});
// ── COULEURS MANQUANTES PAR MODÈLE — ajouté 03/07, à la demande du manager : "dire pour chaque téléphone
// quelle couleur il manque". Le "ref" d'un téléphone est une simple chaîne ("APPLE IPHONE 13 MINUIT 128 GO")
// sans champ couleur séparé : il n'existe ni catalogue officiel des couleurs par modèle dans les données, ni
// fonction existante pour extraire la couleur. Plutôt que d'inventer une liste de couleurs "officielles"
// (aucune source ne les donne), l'approche retenue est 100% basée sur nos propres données réelles : pour
// chaque modèle (marque+nom, sans la couleur ni le stockage), on regarde TOUTES les couleurs qu'on a déjà eues
// en stock OU déjà vendues par le passé (STOCK_BASE + HISTORIQUE_VENDUS), et on compare à ce qu'on a
// ACTUELLEMENT en stock. Une couleur "manquante" = une couleur de ce modèle qu'on a déjà vendue/stockée avant,
// mais absente du stock actuel. Ça ne prétend jamais dire "toutes les couleurs qui existent chez le
// fabricant" — seulement "les couleurs de ce modèle qu'on sait vendre, et qu'on n'a plus en ce moment".
// Dictionnaire de couleurs construit à la main à partir des mots réellement observés dans les 292 références
// distinctes de STOCK_BASE+HISTORIQUE_VENDUS (aucune couleur inventée). Les couleurs à 2-3 mots sont testées
// avant les couleurs à 1 mot pour ne pas couper "GRIS SIDERAL" en juste "GRIS", etc.
const COULEURS_MULTI_MOTS = [
    "NOIR ABSOLU TITANE", "NOIR PRISME CRUSH", "NOIR DE MINUIT", "NOIR DE JAIS",
    "GRIS SIDERAL", "GRIS SIDÉRAL", "NOIR SIDERAL", "NOIR SIDÉRAL",
    "VERT NUIT", "VERT ALPIN", "BLEU PACIFIQUE", "BLEU ALPIN", "BLEU NUIT", "BLEU CIEL",
    "BLEU CORAIL", "BLEU OCEAN", "BLEU AZUR", "BLEU INTENSE", "BLEU PRISMATIQUE", "BLEU CLAIR",
    "VIOLET INTENSE", "VIOLET CLAIR", "ORANGE COSMIQUEE", "ORANGE COSMIQUE",
    "LUMIERE STELLAIRE", "LUMIÈRE STELLAIRE", "JAUNE TITANE",
    "TITANE NATUREL", "TITANE NOIR", "TITANE BLANC", "TITANE BLEU", "TITANE SABLE", "NOIR TITANE",
    "GRIS MARBRE", "GRIS ANTHRACITE", "GRIS PERLE", "GRIS GRAPHITE", "NOIR MINUIT", "NOIR COSMIQUE",
    "NOIR STELLAIRE", "NOIR VOLCANIQUE", "MIDNIGHT BLACK", "MOONLIGHT WHITE", "AWESOME BLACK",
    "DARK PEARL", "PHANTOM VIOLET", "GLOWING GREEN", "BLANC NEIGE", "INFINITE BLACK",
];
const COULEURS_1_MOT = [
    "NOIR", "BLANC", "BLEU", "VERT", "ROUGE", "ROSE", "MAUVE", "GRIS", "ARGENT", "OR", "JAUNE",
    "VIOLET", "GOLD", "OUTREMER", "LAVANDE", "OLIVE", "CORAIL", "GRAPHITE", "MINUIT", "SABLE",
    "GRAYGREEN", "AURORE",
];
const COULEURS_CONNUES = [...COULEURS_MULTI_MOTS, ...COULEURS_1_MOT];
// Variantes orthographiques/accents observées dans les données pour la MÊME couleur réelle (typos ou export
// incohérent) — normalisées pour ne pas signaler une "couleur manquante" qui est juste une variante d'accent
// de ce qu'on a déjà.
const COULEUR_NORMALISATION = {
    "NOIR SIDÉRAL": "NOIR SIDERAL",
    "LUMIÈRE STELLAIRE": "LUMIERE STELLAIRE",
    "ORANGE COSMIQUEE": "ORANGE COSMIQUE",
};
function parseRefModeleCouleur(ref) {
    let s = ref.replace(/\s*\/.*$/, "").replace(/\s*\+.*$/, "").trim(); // enlève bundles ("+ MONTRE") et suffixes ("/ BACK")
    s = s.replace(/\s*\d+\s*GO?$/i, "").trim(); // enlève le stockage ("128 GO", "256GO"…)
    for (const c of COULEURS_CONNUES) {
        if (s === c || s.endsWith(" " + c)) {
            const modele = s.slice(0, s.length - c.length).trim();
            if (modele)
                return { modele, couleur: COULEUR_NORMALISATION[c] || c };
        }
    }
    return null; // pas de couleur reconnue dans la référence (ex. pas de couleur du tout, ou trop atypique) — exclu de l'analyse plutôt que deviné
}
const COULEURS_DEJA_VUES = {}; // modele -> Set de couleurs déjà en stock ou vendues (historique complet)
for (const p of [...STOCK_BASE, ...HISTORIQUE_VENDUS]) {
    const r = parseRefModeleCouleur(p.ref);
    if (!r)
        continue;
    (COULEURS_DEJA_VUES[_a = r.modele] || (COULEURS_DEJA_VUES[_a] = new Set())).add(r.couleur);
}
const COULEURS_ACTUELLES = {}; // modele -> Set de couleurs actuellement en stock
for (const p of STOCK_BASE) {
    const r = parseRefModeleCouleur(p.ref);
    if (!r)
        continue;
    (COULEURS_ACTUELLES[_b = r.modele] || (COULEURS_ACTUELLES[_b] = new Set())).add(r.couleur);
}
const COULEURS_MANQUANTES_PAR_MODELE = Object.keys(COULEURS_ACTUELLES).map(modele => {
    const actuelles = [...COULEURS_ACTUELLES[modele]];
    const manquantes = [...(COULEURS_DEJA_VUES[modele] || new Set())].filter(c => !COULEURS_ACTUELLES[modele].has(c));
    return { modele, actuelles, manquantes };
}).filter(m => m.manquantes.length > 0).sort((a, b) => b.manquantes.length - a.manquantes.length);
// ── % DE ROTATION RESTANTE PAR ARTICLE (ajouté 10/07, demande manager "pour chaque téléphone avoir le % de
// rotation qui reste en magasin ainsi que sa rentabilité") ────────────────────────────────────────────────
// Rentabilité : déjà calculée plus haut, par article (STOCK[].score, 0-10 — cf. formule en tête de fichier,
// Marge % ×2 + Marge € ×1.5 + Âge en rayon inversé ×2 + Grade ×2 + Taux retour inversé ×1.5).
// % de rotation restante : PAS un chiffre officiel Kyklos — calcul maison à partir de nos propres ventes
// réelles. Pour chaque modèle (marque + nom, couleur/stockage ignorés via parseRefModeleCouleur), on calcule
// le délai moyen réel entre achat et vente sur l'historique (HISTORIQUE_VENDUS). Pour un article encore en
// stock, on compare son âge actuel à ce délai moyen : % restant = 100 − (âge ÷ délai moyen du modèle × 100).
// Négatif = déjà au-delà du délai moyen habituel pour CE modèle (pas forcément invendable, juste plus lent
// que la moyenne de ce modèle). Modèles avec moins de 3 ventes historiques : échantillon jugé trop faible,
// on affiche "—" plutôt que d'inventer un pourcentage peu fiable.
const DELAI_VENTE_PAR_MODELE = {}; // "marque|modele" -> {sommeJours, n, joursListe}
for (const v of HISTORIQUE_VENDUS) {
    if (!v.venduLe || !v.dateAchat)
        continue;
    const r = parseRefModeleCouleur(v.ref);
    const cle = `${v.brand}|${r ? r.modele : v.ref}`;
    const tsAchat = parseFR(v.dateAchat).getTime();
    const tsVente = parseFRDateTime(v.venduLe);
    if (tsVente == null)
        continue;
    const jours = Math.round((tsVente - tsAchat) / 86400000);
    if (jours < 0)
        continue; // dates incohérentes (rare) — ignoré plutôt que fabriqué
    if (!DELAI_VENTE_PAR_MODELE[cle])
        DELAI_VENTE_PAR_MODELE[cle] = { sommeJours: 0, n: 0, joursListe: [] };
    DELAI_VENTE_PAR_MODELE[cle].sommeJours += jours;
    DELAI_VENTE_PAR_MODELE[cle].n += 1;
    DELAI_VENTE_PAR_MODELE[cle].joursListe.push(jours);
}
function rotationInfo(p) {
    const r = parseRefModeleCouleur(p.ref);
    const cle = `${p.brand}|${r ? r.modele : p.ref}`;
    const d = DELAI_VENTE_PAR_MODELE[cle];
    if (!d || d.n < 3)
        return { pct: null, delaiMoyen: null, nVentes: d ? d.n : 0 };
    const delaiMoyen = d.sommeJours / d.n;
    const pct = Math.round((1 - p.jours / delaiMoyen) * 100);
    return { pct, delaiMoyen: Math.round(delaiMoyen), nVentes: d.n };
}
// ── ROTATION PAR MODÈLE — nouvel onglet dédié (ajouté 10/07, demande manager "voir la rotation des produits,
// genre un iphone 15 il se vend au bout de combien de temps en moyenne avec des stats et des %"). Regroupe,
// PAR MODÈLE (marque+nom, couleur/stockage ignorés), le délai réel de vente observé sur l'historique
// (DELAI_VENTE_PAR_MODELE ci-dessus) avec le stock actuellement en rayon pour ce modèle. Médiane/min/max
// calculés sur le même échantillon (joursListe) que la moyenne — même règle de fiabilité : en dessous de 3
// ventes historiques pour un modèle, aucune statistique n'est affichée (null → "—" à l'affichage), pour ne
// jamais fabriquer un chiffre sur un échantillon trop faible.
function medianOf(arr) {
    const s = [...arr].sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 !== 0 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}
const ROTATION_PAR_MODELE = Object.entries(DELAI_VENTE_PAR_MODELE).map(([cle, d]) => {
    const [brand, modele] = cle.split("|");
    const stockActuelItems = STOCK.filter(p => {
        if (p.venduLe || p.brand !== brand)
            return false;
        const r = parseRefModeleCouleur(p.ref);
        return (r ? r.modele : p.ref) === modele;
    });
    const pctsActuels = stockActuelItems.map(p => rotationInfo(p).pct).filter(x => x != null);
    const fiable = d.n >= 3;
    return {
        brand, modele,
        nVentes: d.n,
        delaiMoyen: fiable ? Math.round(d.sommeJours / d.n) : null,
        delaiMedian: fiable ? medianOf(d.joursListe) : null,
        delaiMin: fiable ? Math.min(...d.joursListe) : null,
        delaiMax: fiable ? Math.max(...d.joursListe) : null,
        stockActuel: stockActuelItems.length,
        rotationMoyenneActuelle: pctsActuels.length ? Math.round(pctsActuels.reduce((s, x) => s + x, 0) / pctsActuels.length) : null,
    };
}).sort((a, b) => { var _a, _b; return ((_a = a.delaiMoyen) !== null && _a !== void 0 ? _a : 1e9) - ((_b = b.delaiMoyen) !== null && _b !== void 0 ? _b : 1e9); });
// ── CENTRE DE NOTIFICATIONS (cloche dans l'en-tête) — ajouté 10/07, demande manager "une cloche qui
// regroupe toutes les notifications de l'application : la dernière grosse vente, les annonces leboncoin, le
// changement de durée en rayon si une gamme spécifique est passée en accélération, anticipation, vieux
// stock". Complété le 10/07 (2e passe) : le manager veut une MAJ tous les matins même s'il n'y a "rien de
// spécial" (pas juste du silence quand rien ne change), les liens Leboncoin recopiés aussi dans Achats
// prioritaires, et une catégorie actualité téléphonie (sorties, keynotes Apple...). 4 sources, à ne pas
// confondre :
//   1) NOTIF_GROSSES_VENTES : calculé ici, à partir de HISTORIQUE_VENDUS (donnée déjà dans l'app, se met à
//      jour seule à chaque nouvel export reçu par le manager) — PAS un "nouveau depuis hier", juste les
//      dernières grosses ventes connues à ce jour.
//   2) NOTIF_QUOTIDIEN : LE cœur de la demande "MAJ tous les matins sans rien demander". Calculé côté
//      SERVEUR par la tâche planifiée quotidienne (8h30), PAS côté navigateur — parce que le manager veut que
//      ça tombe chaque matin automatiquement, même s'il n'ouvre pas l'app ce jour-là (une notification
//      calculée seulement à l'ouverture ne serait pas "automatique tous les matins"). Contient les
//      changements de statut durée en rayon (comparaison avec la veille, via
//      /home/claude/output/rayon_snapshot_prev.json mis à jour par la tâche planifiée) ET un message neutre
//      "rien de spécial aujourd'hui" si aucun changement détecté — jamais de silence.
//   3) LBC_DEALS : mêmes annonces Leboncoin, réutilisées aussi dans l'onglet "Achats prioritaires" (demande
//      manager "quitte à mettre dans les achats prioritaires les liens leboncoin").
//   4) NOTIF_ACTUALITE_TELEPHONIE : actualité du secteur (sorties de téléphones, keynotes Apple/Samsung...),
//      calculée par la même tâche planifiée via recherche web, PAS un calcul à partir de nos propres données.
// Les 4 sont "aussi fraîches que le dernier fichier reçu" : cette page est un fichier unique sans serveur,
// donc pas de connexion live — l'automatisation vient de la tâche planifiée qui renvoie un fichier à jour
// chaque matin à 8h30 (et un message de notification/email en parallèle), pas d'un rafraîchissement dans le
// navigateur pendant que la page reste ouverte.
const SEUIL_GROSSE_VENTE = 300; // € — seuil affiché à l'utilisateur (pas un chiffre caché) : une vente ≥ ce montant déclenche une notification "grosse vente"
const NOTIF_GROSSES_VENTES = HISTORIQUE_VENDUS
    .filter(v => v.statut === "VENDU" && v.venduLe && v.prixVente >= SEUIL_GROSSE_VENTE)
    .sort((a, b) => (parseFRDateTime(b.venduLe) || 0) - (parseFRDateTime(a.venduLe) || 0))
    .slice(0, 8);
// Ajouté 10/07 (demande manager : "parle pas que des ventes, parle des vieux stock, retour, etc.") : les
// retours dont la dernière transaction connue est un retour, mais qui ne sont pas confirmés physiquement de
// retour en rayon (statut RETOURNE_AVERIFIER, même liste que le badge "⚪ RETOUR NON CONFIRMÉ" de la Caisse
// rapide). Pas de date de retour dans nos données (contrairement à venduLe pour les ventes), donc impossible
// d'annoncer "nouveau depuis hier" sans l'inventer : présentés comme une liste d'action permanente ("encore à
// vérifier physiquement"), pas comme un évènement du jour.
const NOTIF_RETOURS_A_VERIFIER = HISTORIQUE_VENDUS
    .filter(v => v.statut === "RETOURNE_AVERIFIER")
    .slice(0, 8);
// NOTIF_QUOTIDIEN : rempli chaque matin par la tâche planifiée. rienASignaler=true + changements=[] tant
// qu'aucune exécution n'a encore eu lieu (état initial honnête, pas une fabrication de "tout va bien").
let NOTIF_QUOTIDIEN = {
    date: null, // "JJ/MM/AAAA HH:MM" de la dernière vérification automatique
    rienASignaler: true,
    changements: [
    // {gc, ref, brand, jours, avant, apres, label} — un par article ayant franchi un palier depuis la veille
    ],
};
// ── ANNONCES LEBONCOIN — alimenté par la tâche planifiée quotidienne "Veille Leboncoin quotidienne - Orange
// 84100" (8h30 chaque matin, zone Orange 84100 STRICTEMENT ~30km — liste blanche de communes autorisées dans
// /home/claude/output/leboncoin_watch_config.json, le filtre "30km" natif de Leboncoin n'étant pas fiable à
// 100% seul). Cf. ce même fichier pour la méthode complète : gamme manquante prioritaire + nos modèles à
// forte rotation, marge indicative jamais comptée sans vérifier l'état déclaré par le vendeur. Vide tant que
// la tâche n'a pas encore tourné une première fois — ne PAS remplir à la main avec des exemples, ce serait
// fabriquer une donnée qui n'est pas passée par le processus de vérification (état déclaré, zone, exclusion
// pièces détachées).
let LBC_DERNIERE_MAJ = null; // "JJ/MM/AAAA HH:MM", mis à jour par la tâche planifiée à chaque exécution
let LBC_DEALS = [
// {date:"11/07/2026 08:04", categorie:"gamme"|"rotation", brand, modele, prix, etat, ville, margeIndicative, url}
];
// ── ACTUALITÉ TÉLÉPHONIE — ajouté 10/07 (demande manager "mets aussi dans cette cloche les notifications
// importantes sur les nouvelles sorties de téléphone, les conférences Apple etc."). Alimenté par la même
// tâche planifiée quotidienne, via recherche web (PAS calculé à partir de nos propres données de vente) :
// sorties produit, keynotes/événements constructeurs, annonces susceptibles d'affecter la valeur de revente
// du stock actuel (ex. une nouvelle sortie fait baisser la cote des modèles précédents). Vide tant que la
// tâche n'a pas encore tourné.
let NOTIF_ACTUALITE_TELEPHONIE = [
// {date:"11/07/2026 08:04", titre:"...", resume:"...", url:"..."}
];
// ── DONNÉES VENTES CORRIGÉES ─────────────────────────────────────────────────
// Retours NON comptabilisés dans les ventes
// Source: Liste_des_produits_vendus.pdf + Liste_des_retours.pdf · TLCE · 10/12/2025→05/07/2026 (mise à jour
// 06/07 : intégration Liste des ventes/retours TLCE du 02 au 05 Juillet — 14 ventes nettes + 1 retour de plus)
// ✅ 08/07 : + 8 ventes et + 2 retours (Journal des ventes détaillé du 06 au 07/07, famille TLCE) — delta
// vérifié ligne à ligne contre le Récapitulatif officiel 01→07/07 (net +6 ventes, +1 580,14€ CA, +501,14€ marge,
// identique aux deux méthodes de calcul).
// ✅ 08/07 (2e passe, question du manager "j'ai vendu que 30 téléphones et 1 retour en juillet ?") : reçu les
// documents COMPLETS et officiels sur toute la période 01→07/07 ("Liste des ventes du 01 Juillet au 07
// Juillet.pdf" 23 pages toutes familles + "Liste retour du 01 Juillet au 07 Juillet.pdf"), qui remplacent la
// reconstruction par deltas ci-dessus pour la famille TLCE. Vérifié ligne à ligne : le TOTAL officiel TLCE
// (Récapitulatif ET Journal détaillé, les deux concordent) donne bien 30 ventes nettes / 9 114,90€ / marge
// 2 393,06€ sur 01→07/07 — confirme exactement le chiffre du manager pour les VENTES. Pour les RETOURS en
// revanche l'écart est réel : le document dédié "Liste retour du 01 Juillet au 07 Juillet.pdf" liste 3 retours
// TLCE sur la période (pas 1) : 02/07 iPhone 15 Pro Titane Naturel (caméra tachée/floue), 06/07 iPhone 12 Pro
// Graphite (batterie qui se décharge vite), 06/07 Samsung Galaxy A14 (tactile aléatoire) — les 3 étaient déjà
// dans RETOURS_DETAIL avant cette vérification, donc aucune correction nécessaire là. Un article supplémentaire
// a aussi été découvert dans le journal détaillé complet, absent des deltas précédents : gc 197605160900 (iPhone
// 15 Pro Titane Naturel) vendu le 02/07 11:57 PUIS retourné le même jour à 17:28 (même caméra tachée que
// ci-dessus) — un aller-retour dans la même journée qui s'annule à 0€ net, mais qui compte comme une transaction
// de vente brute en plus (d'où VENTES_BRUTES +1 ci-dessous). Cet article reste suivi comme "à vérifier" (statut
// RETOURNE_AVERIFIER), pas remis en vente automatiquement.
const VENTES_BRUTES = 373; // transactions qty>0 uniquement (ventes finales, hors retournées) — TÉLÉPHONES uniquement — +1 le 08/07 (2e passe) pour le gc 197605160900 vendu puis retourné le même jour 02/07, absent des deltas précédents
const RETOURS_NB = 54; // transactions qty<0 uniquement — TÉLÉPHONES uniquement — inchangé (le retour de ce même gc au 02/07 était déjà comptabilisé)
const CA_BRUT_TEL = 146059.20;
const CA_RETOURS_TEL = 18885.52;
const CA_NET_TEL = 127173.68;
const MARGE_BRUTE_TEL = 39621.91;
const MARGE_RETOURS_TEL = 5334.08;
const MARGE_NETTE_TEL = 34287.83;
// ── ACCESSOIRES (hydrogels) — ajouté 03/07, à la demande du manager : "reprend les documents aussi et compte
// les hydrogels ... dans les ventes, tu le mets pas dans le stock tu le mets juste dans le total" + "les
// telephones filaires c'est les accessoires téléphones tu les mets ensemble" — CORRIGÉ 03/07 après réception
// des 7 rapports officiels "CA [Mois] 2026 TLCE.pdf" (Récapitulatif par catégories, un par mois, Janvier à
// Juillet). Ces rapports confirment 3 catégories TLCE : TLCE (téléphones), TLAC (accessoire tel) et TLFI
// (téléphonie filaire — en réalité 100% des lignes de cette catégorie dans le journal détaillé sont des
// "HYDROGEL TRANSPARENT", pas de vrais téléphones filaires : le manager avait raison, TLFI = accessoires).
// Recherche du produit "Fairpolys" demandé : introuvable tel quel, mais très probable qu'il s'agisse de
// "FAIRPLAY" (marque réelle de câbles/chargeurs/coques trouvée en nombre dans TLAC — confusion phonétique
// probable). Chiffres ci-dessous = somme exacte TLAC+TLFI des 7 rapports officiels mensuels (source la plus
// fiable disponible, remplace l'estimation "hydrogels uniquement" du 03/07 matin qui ne couvrait qu'environ
// la moitié du total réel).
// mise à jour 06/07 : +18 lignes TLAC(8)+TLFI(10) nettes du Journal des ventes du 02 au 05/07 (le 01/07 seul
// n'est pas disponible en détail ligne à ligne, seulement en agrégat — cf. ACCESSOIRES_PAR_MOIS.Juil ci-dessous)
// ✅ 08/07 : +6 unités nettes (Journal des ventes du 06 au 07/07 : 1 Belkin/Autre, 2 Ocadia/Hydrogel côté TLAC,
// 3 Hydrogel Transparent côté TLFI ; une paire Fairplay +1/-1 le même jour s'annule, non comptée). CA/marge du
// delta pris directement sur le Récapitulatif officiel 01→07/07 (plus fiable que la somme ligne à ligne) :
// TLAC+TLFI = 481,80€ CA / 402,83€ marge sur la période, contre 385,86€/317,02€ pour 01→05/07.
const ACCESSOIRES_VENTES_NB = 253 + 64 + 18 + 6; // qté vendue totale TLAC+TLFI (cf. rapports officiels + journal détaillé)
const ACCESSOIRES_CA_NET = 5460.87; // déjà net des retours (rapports officiels mensuels = chiffres nets)
const ACCESSOIRES_MARGE_NETTE = 4477.13;
// Répartition mensuelle exacte (source : les 7 rapports officiels CA_[Mois]_2026_TLCE.pdf, colonnes TLAC +
// TLFI additionnées) — Juillet mis à jour 08/07 : couvre maintenant 01/07→07/07 (Récapitulatif officiel du
// 01 au 07 Juillet), plus seulement 01/07→05/07.
const ACCESSOIRES_PAR_MOIS = {
    Jan: { ca: 462.77, marge: 376.06 }, Fév: { ca: 753.53, marge: 576.19 }, Mar: { ca: 828.87, marge: 677.24 },
    Avr: { ca: 1107.87, marge: 896.33 }, Mai: { ca: 822.61, marge: 701.73 }, Jun: { ca: 1003.42, marge: 846.75 }, Juil: { ca: 481.80, marge: 402.83 },
};
// Objectifs mensuels de MARGE BRUTE (donnés par le manager 03/07 — "c'est que de la marge brute", à ne pas
// confondre avec CA_TARGET_MENSUEL qui est bien l'objectif de CA VENTES, confirmé par le manager). Pas
// d'objectif connu pour Jan/Fév/Mar → absent du dictionnaire, la courbe objectif ne démarre qu'à Avril.
// Juillet : objectif du mois complet, mais le réalisé n'a que 5 jours de recul (01/07→05/07) pour l'instant.
const MARGE_TARGET_PAR_MOIS = { Avr: 8000, Mai: 12000, Jun: 9000, Juil: 9000 };
// Marge Brute OFFICIELLE par mois — TOTAL (toutes catégories : TLAC+TLCE+TLFI) tel qu'imprimé sur la ligne
// "TOTAL" de chacun des 7 rapports officiels CA_[Mois]_2026_TLCE.pdf. Ajouté 03/07 (2e correction) suite à la
// remarque du manager : "en juin on a pas fait 8977,75 de Marge mais 8124,39€" — l'ancien calcul (marge
// téléphones reconstruite à partir des transactions + marge accessoires) donnait 8977,75€ pour juin, alors que
// le rapport officiel du magasin indique 8124,39€. L'écart vient des mêmes petits décalages mensuels déjà
// signalés pour le nombre de téléphones (ex. juin : 91 reconstruits vs 87 officiels). Cette table remplace donc
// la reconstruction par le chiffre officiel, mois par mois, pour tout affichage de "Marge Brute mensuelle"
// (graphiques Dashboard). Chiffres exacts, aucune estimation.
// Juillet mis à jour 08/07 (Récapitulatif officiel TOUTES catégories du 01 au 07 Juillet, ligne TOTAL :
// 62 ventes nettes, 9 596,70€ CA, 2 795,89€ marge) : couvre maintenant 7 jours, pas 5.
const CA_MARGE_OFFICIEL_PAR_MOIS = {
    Jan: { ca: 7751.54, marge: 2795.23 },
    Fév: { ca: 16801.19, marge: 4332.01 },
    Mar: { ca: 21008.32, marge: 5778.08 },
    Avr: { ca: 30841.20, marge: 9251.66 },
    Mai: { ca: 19802.08, marge: 5789.21 },
    Jun: { ca: 27782.34, marge: 8124.39 },
    Juil: { ca: 9596.70, marge: 2795.89 },
};
// Répartition des accessoires (Hydrogel vs Fairplay vs divers) — ajouté 03/07 à la demande du manager ("le %
// de Hydrogel et coque Fairplay", "combien d'accessoires vendus en moyenne avec un téléphone"). Reconstruite en
// classant chacune des 317 lignes TLAC+TLFI du journal détaillé (Doc3) par mot-clé dans la désignation :
// "HYDROGEL"/"OCADIA" → Hydrogel (protections d'écran), "FAIRPLAY"/"FARIPLAY" → Fairplay (câbles/chargeurs/
// coques), le reste → Divers. Mise à jour 06/07 : +8 Fairplay et +10 Hydrogel (TLAC/TLFI du Journal des ventes
// du 02 au 05/07, chaque ligne vérifiée individuellement, 100% Fairplay côté TLAC et 100% Hydrogel côté TLFI
// sur cette sous-période). Le 01/07 seul (8 lignes, dans ACCESSOIRES_PAR_MOIS.Juil) n'a pas de détail
// ligne-à-ligne disponible : non réparti ici, d'où un léger écart (335 dans ACCESSOIRES_VENTES_NB vs 335
// ci-dessous — les deux collent car le 01/07 n'est compté dans aucun des deux compteurs détaillés).
// ✅ 08/07 : +1 Belkin/Autre (9,99€/7,35€), +2 Ocadia/Hydrogel (29,98€/27,18€), +3 Hydrogel Transparent/Hydrogel
// (55,97€/51,29€) — le même écart de 178,83€ que ci-dessus persiste (01/07 non réparti), inchangé depuis le 06/07.
const ACCESSOIRES_DETAIL = {
    HYDROGEL: { qte: 168, ca: 2806.01, marge: 2624.24 },
    FAIRPLAY: { qte: 151, ca: 2359.92, marge: 1613.77 },
    AUTRE: { qte: 22, ca: 473.77, marge: 359.86 },
};
// Totaux "tout confondu" (téléphones + accessoires) — utilisés par les KPI globaux du Dashboard (vue
// d'ensemble de toute l'activité du magasin). Les onglets Ventes/Retours/Mon Stock restent 100% téléphones
// (cf. CA_BRUT_TEL etc. ci-dessus) puisque leurs tableaux détaillés ne listent que des téléphones.
// CORRIGÉ 03/07 (3e passe) : CA_NET/MARGE_NETTE prennent maintenant la somme des 7 rapports officiels
// mensuels (cf. CA_MARGE_OFFICIEL_PAR_MOIS) plutôt que la reconstruction téléphones+accessoires — suite à la
// confirmation du manager : "le CA Net on est à 126 006,54 avec 36 801,99 de marge brute du 10 Janvier au
// 01 Juillet" (= exactement la somme des 7 rapports, vérifié). CA_RETOURS/MARGE_RETOURS restent 100%
// téléphones (RETOURS_DETAIL réel, les rapports officiels ne détaillent pas les retours séparément) ; CA_BRUT/
// MARGE_BRUTE = net officiel + ces retours connus, pour garder le même sens ("impact retours") qu'avant.
const round2 = n => Math.round(n * 100) / 100;
const sumOfficiel = k => round2(Object.values(CA_MARGE_OFFICIEL_PAR_MOIS).reduce((s, m) => s + m[k], 0));
const CA_RETOURS = CA_RETOURS_TEL;
const CA_NET = sumOfficiel("ca");
const MARGE_RETOURS = MARGE_RETOURS_TEL;
const MARGE_NETTE = sumOfficiel("marge");
const CA_BRUT = round2(CA_NET + CA_RETOURS);
const MARGE_BRUTE = round2(MARGE_NETTE + MARGE_RETOURS);
const PU_ACHAT = 251.07;
const PM_VENTE = Math.round(CA_BRUT_TEL / VENTES_BRUTES); // prix de vente moyen d'un TÉLÉPHONE — base inchangée, pas faussé par les accessoires
const STOCK_VAL = 20154.68; // Valeur du stock TTC TLCE, Récapitulatif officiel du 08/07 (125 articles à cet instant,
// 28 min après la photo de stock à 124 articles utilisée pour STOCK_BASE : 1 vente probable entre les deux)
const TARGET = 35000;
// ── ACCÉLÉRATION PRIX (source officielle) — ajouté 08/07, à la demande du manager ────────────────
// Contrairement à AGE_BAISSE/AGE_VIEUX ci-dessus (calculés uniquement sur l'ancienneté), cette liste vient
// directement du document "Accélération du 08 Juillet" (rapport dédié EasyCash), qui indique pour chaque
// article si une baisse de prix a DÉJÀ été appliquée (colonne "PV MODIFIÉ" renseignée) ou si elle reste à
// faire (colonne vide, "easyprice" = prix EasyPrice suggéré par le réseau). 35 articles au total le 08/07 :
// 20 déjà accélérés, 15 encore à accélérer. C'est cette source qui fait foi pour savoir si un article a
// "déjà été baissé" : un article peut être à la fois "vieux stock" (≥60j, toujours vrai par ancienneté) ET
// "déjà accéléré" (prix déjà traité) — les deux listes ci-dessous sont donc volontairement indépendantes
// des statuts VIEUX/BAISSE calculés plus haut, pour ne pas re-suggérer une baisse déjà faite.
// ⚠️ Constaté en intégrant ces données : le prix affiché dans la photo de stock du 08/07 11:45 (PUV TTC)
// n'était PAS encore mis à jour avec la baisse pour ces 20 articles (il montrait encore l'ancien prix) —
// c'est pourquoi STOCK_BASE utilise ici le prix "PV MODIFIÉ" de ce document plutôt que celui de la photo de
// stock, qui avait 28 minutes de retard sur cette mise à jour de prix.
const ACCELERATION_DATA = [
    { gc: "197601157507", ref: "APPLE iPhone 11 Noir 64 Go", grade: "D", pvAvant: 189.99, pvModifie: null, easyprice: 159.99, joursAchat: 173, dejaAccelere: false },
    { gc: "197601208353", ref: "APPLE iPhone 14 Mauve 128 Go", grade: "D", pvAvant: 404.99, pvModifie: null, easyprice: 359.99, joursAchat: 168, dejaAccelere: false },
    { gc: "197601238811", ref: "MOTOROLA Moto G84 5G Bleu nuit 256 Go", grade: "D", pvAvant: 129.99, pvModifie: null, easyprice: null, joursAchat: 165, dejaAccelere: false },
    { gc: "197602091471", ref: "APPLE IPHONE 13 BLEU 128 GO", grade: "D", pvAvant: 334.99, pvModifie: null, easyprice: 284.99, joursAchat: 148, dejaAccelere: false },
    { gc: "197602213827", ref: "APPLE iPhone XR Noir 64 Go", grade: "D", pvAvant: 119.99, pvModifie: null, easyprice: 124.99, joursAchat: 136, dejaAccelere: false },
    { gc: "197601299868", ref: "OPPO RENO 2 Z NOIR 128 GO", grade: "D", pvAvant: 94.99, pvModifie: null, easyprice: null, joursAchat: 125, dejaAccelere: false },
    { gc: "197603205664", ref: "APPLE iPhone 12 Bleu 128 Go", grade: "D", pvAvant: 70.0, pvModifie: null, easyprice: 224.99, joursAchat: 109, dejaAccelere: false },
    { gc: "197601279582", ref: "XIAOMI Mi 10T Lite 5G Gris perle 128 Go", grade: "D", pvAvant: 104.99, pvModifie: null, easyprice: 119.99, joursAchat: 102, dejaAccelere: false },
    { gc: "197603205663", ref: "SAMSUNG Galaxy S22 Noir 128 Go", grade: "D", pvAvant: 234.99, pvModifie: null, easyprice: 244.99, joursAchat: 102, dejaAccelere: false },
    { gc: "197602071310", ref: "SAMSUNG Galaxy A06 Gold 64 Go", grade: "B", pvAvant: 114.99, pvModifie: 109.99, easyprice: 114.99, joursAchat: 102, dejaAccelere: true },
    { gc: "197512293141", ref: "APPLE iPhone SE (2020) Blanc 64 Go", grade: "C", pvAvant: 109.99, pvModifie: 99.99, easyprice: 119.99, joursAchat: 88, dejaAccelere: true },
    { gc: "197604299149", ref: "APPLE iPhone 14 Pro Max Noir sidéral 128", grade: "D", pvAvant: 534.99, pvModifie: null, easyprice: 519.99, joursAchat: 69, dejaAccelere: false },
    { gc: "197605160984", ref: "SAMSUNG Galaxy A04s Noir 64 Go", grade: "D", pvAvant: 79.99, pvModifie: null, easyprice: null, joursAchat: 52, dejaAccelere: false },
    { gc: "197605161011", ref: "APPLE iPhone 17 Bleu intense 256 Go", grade: "A", pvAvant: 879.99, pvModifie: 839.99, easyprice: 839.99, joursAchat: 52, dejaAccelere: true },
    { gc: "197605181221", ref: "SAMSUNG Galaxy Z Fold5 Noir 1000 Go", grade: "C", pvAvant: 629.99, pvModifie: 599.99, easyprice: null, joursAchat: 50, dejaAccelere: true },
    { gc: "197605231571", ref: "SAMSUNG GALAXY S23 ULTRA VERT 512 GO", grade: "A", pvAvant: 509.99, pvModifie: 489.99, easyprice: 489.99, joursAchat: 45, dejaAccelere: true },
    { gc: "197604228372", ref: "APPLE iPhone XS Argent 64 Go", grade: "C", pvAvant: 119.99, pvModifie: 109.99, easyprice: 129.99, joursAchat: 38, dejaAccelere: true },
    { gc: "197601228656", ref: "APPLE iPhone XR Noir 64 Go", grade: "B", pvAvant: 129.99, pvModifie: 124.99, easyprice: 124.99, joursAchat: 38, dejaAccelere: true },
    { gc: "197605292369", ref: "APPLE iPhone 11 Vert 64 Go", grade: "B", pvAvant: 159.99, pvModifie: 149.99, easyprice: 164.99, joursAchat: 38, dejaAccelere: true },
    { gc: "197602071313", ref: "APPLE iPhone 11 Pro Max Vert nuit 256 Go", grade: "C", pvAvant: 239.99, pvModifie: 229.99, easyprice: 254.99, joursAchat: 38, dejaAccelere: true },
    { gc: "197602071311", ref: "SAMSUNG Galaxy A53 5G Bleu 128 Go", grade: "B", pvAvant: 179.99, pvModifie: 169.99, easyprice: 179.99, joursAchat: 35, dejaAccelere: true },
    { gc: "197606057251", ref: "APPLE iPhone SE (2020) Blanc 64 Go", grade: "A", pvAvant: 129.99, pvModifie: 119.99, easyprice: 119.99, joursAchat: 32, dejaAccelere: true },
    { gc: "197606057253", ref: "APPLE iPhone SE (2020) Rouge 64 Go", grade: "A", pvAvant: 129.99, pvModifie: 114.99, easyprice: 114.99, joursAchat: 32, dejaAccelere: true },
    { gc: "197606057252", ref: "APPLE iPhone SE (2020) Noir 64 Go", grade: "A", pvAvant: 129.99, pvModifie: 114.99, easyprice: 114.99, joursAchat: 32, dejaAccelere: true },
    { gc: "197606057250", ref: "APPLE iPhone 13 Pro Graphite 128 Go", grade: "A", pvAvant: 399.99, pvModifie: 384.99, easyprice: 384.99, joursAchat: 32, dejaAccelere: true },
    { gc: "197606057249", ref: "SAMSUNG Galaxy Xcover 5 Noir 64 Go", grade: "C", pvAvant: 79.99, pvModifie: 69.99, easyprice: 89.99, joursAchat: 32, dejaAccelere: true },
    { gc: "197601310048", ref: "APPLE iPhone XS Gris sidéral 256 Go", grade: "B", pvAvant: 159.99, pvModifie: 149.99, easyprice: 149.99, joursAchat: 25, dejaAccelere: true },
    { gc: "197606208344", ref: "APPLE IPHONE 14 BLANC 128 GO", grade: "B", pvAvant: 364.99, pvModifie: 354.99, easyprice: 354.99, joursAchat: 17, dejaAccelere: true },
    { gc: "197602162866", ref: "APPLE iPhone 14 Bleu 128 Go", grade: "A", pvAvant: 369.99, pvModifie: 354.99, easyprice: 354.99, joursAchat: 13, dejaAccelere: true },
    { gc: "197606268816", ref: "XIAOMI Redmi Note 14 Pro 5G Noir 256 Go", grade: "A", pvAvant: 209.99, pvModifie: null, easyprice: 199.99, joursAchat: 11, dejaAccelere: false },
    { gc: "197607028993", ref: "APPLE iPhone 14 Plus Lumière stellaire 1", grade: "D", pvAvant: 409.99, pvModifie: null, easyprice: 399.99, joursAchat: 5, dejaAccelere: false },
    { gc: "197607039092", ref: "SAMSUNG Galaxy A16 Bleu nuit 128 Go", grade: "A", pvAvant: 149.99, pvModifie: null, easyprice: 139.99, joursAchat: 4, dejaAccelere: false },
    { gc: "197607039100", ref: "SAMSUNG Galaxy S24 Ultra Gris titane 256", grade: "A", pvAvant: 619.99, pvModifie: null, easyprice: 589.99, joursAchat: 3, dejaAccelere: false },
    { gc: "197602071429", ref: "XIAOMI Redmi Note 8T Gris 64 Go", grade: "B", pvAvant: 79.99, pvModifie: 69.99, easyprice: 69.99, joursAchat: -1, dejaAccelere: true },
    { gc: "197606278883", ref: "APPLE iPhone 14 Lumière stellaire 128 Go", grade: "B", pvAvant: 374.99, pvModifie: 354.99, easyprice: 354.99, joursAchat: -1, dejaAccelere: true },
];
const ACCELERATION_DEJA = ACCELERATION_DATA.filter(a => a.dejaAccelere);
const ACCELERATION_A_FAIRE = ACCELERATION_DATA.filter(a => !a.dejaAccelere);
// ── DURÉE EN RAYON (calculée via gencode) ─────────────────────────────────────
// 1975MMJJ = 2025, 1976MMJJ = 2026
// Règles TLCE (seuils donnés par le manager, corrigé 01/07) :
// <15j = OK 🟢 | 15-29j = CÔTE ANTICIPATION 🔵 (vérifier prix/nettoyer/étiquette) | 30-59j = CÔTE ACCÉLÉRATION 🟡 (baisser le prix) | ≥60j = CÔTE ALERTE 🔴 (vieux stock)
// Les 2 articles vendus après la photo de stock (venduLe) sont exclus de ces stats "rayon" : ils ne sont plus réellement en rayon.
const STOCK_EN_RAYON = STOCK.filter(p => !p.venduLe);
const AGE_OK = STOCK_EN_RAYON.filter(p => p.statut === "OK").length;
const AGE_ANTICIPATION = STOCK_EN_RAYON.filter(p => p.statut === "ANTICIPATION").length;
const AGE_BAISSE = STOCK_EN_RAYON.filter(p => p.statut === "BAISSE").length;
const AGE_VIEUX = STOCK_EN_RAYON.filter(p => p.statut === "VIEUX").length;
const AGE_MOY = STOCK_EN_RAYON.length ? Math.round(STOCK_EN_RAYON.reduce((s, p) => s + p.jours, 0) / STOCK_EN_RAYON.length) : 0;
const AGE_MAX = STOCK_EN_RAYON.length ? Math.max(...STOCK_EN_RAYON.map(p => p.jours)) : 0;
// ── PRIX DÉGRESSIF SUGGÉRÉ (ajouté 01/07) ─────────────────────────────────────
// Suggestion de baisse de prix basée sur le statut d'ancienneté (règle TLCE), pour vider le vieux stock
// au lieu de le laisser au prix plein pendant des mois. Purement indicatif — n'écrit rien nulle part,
// c'est à l'équipe de valider et d'appliquer le nouveau prix en rayon/plateformes.
function prixSuggere(p) {
    if (p.statut === "VIEUX")
        return Math.round(p.prixVente * 0.80 * 100) / 100; // -20%
    if (p.statut === "BAISSE")
        return Math.round(p.prixVente * 0.90 * 100) / 100; // -10%
    return p.prixVente;
}
// ── OBJECTIF MENSUEL DE CA (ajouté 01/07) ─────────────────────────────────────
// Même palier que l'objectif de valeur de stock (35 000€) affiché en haut de l'appli — à ajuster si le vrai
// objectif mensuel de CA communiqué par le manager diffère de celui du stock.
const CA_TARGET_MENSUEL = 35000;
// ── SKU GLOBAL ────────────────────────────────────────────────────────────────
// Registre unique reliant CHAQUE SKU à un téléphone, qu'il soit encore en stock (photo du 02/07) OU déjà
// vendu (vraies transactions Liste_des_produits_vendus.pdf). Corrigé 01/07 : le SKU = le gencode réel de l'article
// (pas un numéro inventé). Un seul SKU/gencode = un seul téléphone, pour toute sa vie dans le système
// (achat → vente/retour). 512 téléphones connus au total (129 en stock + 383 déjà vendus/retournés).
// EN_STOCK  : présent sur la photo de stock actuelle et pas vendu depuis (cf. VENTES_APRES_PHOTO).
// VENDU     : vente réelle enregistrée, plus disponible.
// A_VERIFIER: dernière transaction connue = un retour, mais absent de la photo de stock (19 cas),
//             à vérifier physiquement plutôt que de trancher automatiquement.
const SKU_UNIVERS = [
    ...STOCK.map(p => ({
        sku: p.sku, gc: p.gc, ref: p.ref, brand: p.brand, dateAchat: p.dateAchat, grade: p.grade, jours: p.jours,
        ageStatut: p.statut, note: p.note, serial: p.serial,
        enStock: !p.venduLe, venduLe: p.venduLe, situation: p.venduLe ? "VENDU" : "EN_STOCK",
        prixVente: p.prixVente, prixAchat: p.prixAchat, marge: p.margeEur,
    })),
    ...HISTORIQUE_VENDUS.map(p => ({
        sku: p.sku, gc: p.gc, ref: p.ref, brand: p.brand, dateAchat: p.dateAchat, grade: null, jours: null,
        ageStatut: null, note: null, serial: "",
        enStock: false, venduLe: p.venduLe, situation: p.statut === "RETOURNE_AVERIFIER" ? "A_VERIFIER" : "VENDU",
        prixVente: p.prixVente, prixAchat: p.prixAchat, marge: p.marge,
    })),
];
const DATA_MOIS = [
    { mois: "Jan", ventes: 23, retours: 1, ca: 6759, marge: 2249 },
    { mois: "Fév", ventes: 38, retours: 7, ca: 15504, marge: 3712 },
    { mois: "Mar", ventes: 58, retours: 7, ca: 19959, marge: 4985 },
    { mois: "Avr", ventes: 71, retours: 3, ca: 28087, marge: 7836 },
    { mois: "Mai", ventes: 59, retours: 13, ca: 19098, marge: 4981 },
    { mois: "Jun", ventes: 91, retours: 20, ca: 28659, marge: 8131 },
    // Juillet mis à jour 08/07 (2e passe) à partir des documents COMPLETS 01→07/07 ("Liste des ventes du 01
    // Juillet au 07 Juillet.pdf" + "Liste retour du 01 Juillet au 07 Juillet.pdf") : ventes 33 = 30 nettes
    // officielles + les 3 lignes de retour comptées séparément (méthodologie de cette app : ventes et retours
    // sont deux compteurs indépendants, pas nettés l'un dans l'autre, cf. VENTES_BRUTES/RETOURS_NB) ; retours 3
    // (02/07, 06/07 x2) ; ca/marge = TOTAL officiel exact de la famille TLCE sur toute la période (net des retours).
    { mois: "Juil", ventes: 33, retours: 3, ca: 9115, marge: 2393 },
];
// CA/marge des RETOURS par mois, + calcul BRUT → RETOURS → FINAL (03/07, demande manager : "faut que tu
// comptes dedans les retours, je veux le calcul final") — IMPORTANT : DATA_MOIS.ca/marge sont déjà les ventes
// NETTES (reconstruites à partir des 350 transactions réellement abouties, retours déjà exclus — vérifié :
// leur somme colle à CA_NET/MARGE_NETTE, pas à CA_BRUT/MARGE_BRUTE). Donc pas question de re-soustraire les
// retours une 2e fois (ça compterait les retours deux fois et fausserait le total). Le calcul explicite,
// mois par mois, est donc : CA brut (= ventes + reprises de ce mois) − CA retours (repris ce mois) = CA final
// (net, déjà = DATA_MOIS.ca). Les 3 valeurs sont maintenant calculées pour que ce calcul soit visible et
// vérifiable sur le graphique, au lieu d'un seul chiffre déjà net sans le détail.
const DATA_MOIS_NET = DATA_MOIS.map(m => {
    const r = RETOURS_PAR_MOIS[m.mois] || { ca: 0, marge: 0 };
    const acc = ACCESSOIRES_PAR_MOIS[m.mois] || { ca: 0, marge: 0 };
    const caRetours = Math.round(r.ca * 100) / 100;
    const margeRetours = Math.round(r.marge * 100) / 100;
    return {
        ...m,
        caRetours, margeRetours,
        caBrut: Math.round((m.ca + caRetours) * 100) / 100,
        margeBrut: Math.round((m.marge + margeRetours) * 100) / 100,
        // CA total mensuel = chiffre OFFICIEL (ligne "TOTAL" des rapports CA_[Mois]_2026_TLCE.pdf — toutes
        // catégories : téléphones + accessoires + filaire), pas la reconstruction téléphones+accessoires —
        // corrigé 03/07 (2e correction) suite à la demande du manager : "prend bien la ligne total vente,
        // genre 27 782,34€" (juin). Même source que margeFinale ci-dessous, pour rester cohérent.
        caFinal: CA_MARGE_OFFICIEL_PAR_MOIS[m.mois].ca,
        // Marge Brute mensuelle = chiffre OFFICIEL (cf. CA_MARGE_OFFICIEL_PAR_MOIS ci-dessus), pas la reconstruction
        // téléphones+accessoires — corrigé 03/07 suite à l'écart signalé par le manager sur juin (8977,75€
        // reconstruit vs 8124,39€ officiel).
        margeFinale: CA_MARGE_OFFICIEL_PAR_MOIS[m.mois].marge,
        // Objectif de marge brute du mois (undefined si aucun objectif connu pour ce mois — cf. MARGE_TARGET_PAR_MOIS)
        margeObjectif: MARGE_TARGET_PAR_MOIS[m.mois],
    };
});
// Reconstruit 02/07 à partir des 452 vraies transactions TLCE (Liste_des_produits_vendus.pdf, 401 ventes)
// + de la liste dédiée des retours (Liste_des_retours.pdf, 51 retours) — période 10/12/2025 → 01/07/2026
// AUTRE regroupe : Blackview, Nothing, Doogee, Doro + Xiaomi Redmi (classé à part du reste de la gamme Xiaomi)
const DATA_MARQUES_VENTES = [
    { brand: "APPLE", ventes: 201, retours: 29, txRet: 12.61, pm: 434, marge: 109, ca: 87154 },
    { brand: "SAMSUNG", ventes: 92, retours: 16, txRet: 14.81, pm: 262, marge: 77, ca: 24077 },
    { brand: "XIAOMI", ventes: 30, retours: 3, txRet: 9.09, pm: 150, marge: 61, ca: 4494 },
    { brand: "OPPO", ventes: 6, retours: 2, txRet: 25, pm: 160, marge: 63, ca: 962 },
    { brand: "AUTRE", ventes: 5, retours: 0, txRet: 0, pm: 89, marge: 36, ca: 445 },
    { brand: "GOOGLE", ventes: 5, retours: 0, txRet: 0, pm: 242, marge: 64, ca: 1210 },
    { brand: "HUAWEI", ventes: 4, retours: 1, txRet: 20, pm: 125, marge: 58, ca: 499 },
    { brand: "HONOR", ventes: 4, retours: 0, txRet: 0, pm: 130, marge: 59, ca: 520 },
    { brand: "MOTOROLA", ventes: 3, retours: 0, txRet: 0, pm: 212, marge: 117, ca: 635 },
];
// Reconstruit 01/07 : top 10 des ventes réelles (qty>0) sur les 426 transactions TLCE
const TOP_PRODUITS = [
    { ref: "APPLE IPHONE 13 MINUIT 128 GO", brand: "APPLE", ventes: 7, retours: 0, pm: 285, marge: 97 },
    { ref: "APPLE IPHONE 13 BLEU 128 GO", brand: "APPLE", ventes: 6, retours: 1, pm: 275, marge: 101 },
    { ref: "APPLE IPHONE 11 NOIR 64 GO", brand: "APPLE", ventes: 5, retours: 1, pm: 149, marge: 44 },
    { ref: "APPLE IPHONE 14 PRO MAX VIOLET INTENSE 128 GO", brand: "APPLE", ventes: 4, retours: 0, pm: 553, marge: 131 },
    { ref: "APPLE IPHONE 14 PRO NOIR SIDERAL 256 GO", brand: "APPLE", ventes: 4, retours: 0, pm: 498, marge: 114 },
    { ref: "APPLE IPHONE 15 NOIR 128 GO", brand: "APPLE", ventes: 4, retours: 2, pm: 462, marge: 115 },
    { ref: "APPLE IPHONE 12 NOIR 64 GO", brand: "APPLE", ventes: 4, retours: 0, pm: 206, marge: 82 },
    { ref: "APPLE IPHONE 11 NOIR 128 GO", brand: "APPLE", ventes: 4, retours: 1, pm: 171, marge: 45 },
    { ref: "SAMSUNG GALAXY A20E NOIR 32 GO", brand: "SAMSUNG", ventes: 4, retours: 0, pm: 79, marge: 35 },
    { ref: "APPLE IPHONE 16 PRO TITANE SABLE 128 GO", brand: "APPLE", ventes: 3, retours: 0, pm: 798, marge: 175 },
];
// Reconstruit 01/07 : produits avec ≥2 retours réels, triés par taux de retour décroissant
const RETOURS_PRODUITS = [
    { ref: "SAMSUNG GALAXY S20 FE BLEU 128 GO", brand: "SAMSUNG", ventes: 1, retours: 2, txRet: 67, motif: "RETR" },
    { ref: "APPLE IPHONE 15 PRO TITANE NATUREL 128 GO", brand: "APPLE", ventes: 1, retours: 2, txRet: 67, motif: "DEFE+RETR" },
    { ref: "APPLE IPHONE 15 BLEU 128 GO", brand: "APPLE", ventes: 1, retours: 2, txRet: 67, motif: "RETR" },
    { ref: "APPLE IPHONE 16 PRO TITANE NATUREL 128 GO", brand: "APPLE", ventes: 1, retours: 2, txRet: 67, motif: "RETR" },
    { ref: "APPLE IPHONE XR NOIR 64 GO", brand: "APPLE", ventes: 3, retours: 2, txRet: 40, motif: "RETR" },
    { ref: "APPLE IPHONE 14 PRO VIOLET INTENSE 128 GO", brand: "APPLE", ventes: 3, retours: 2, txRet: 40, motif: "RETR" },
    { ref: "APPLE IPHONE 15 NOIR 128 GO", brand: "APPLE", ventes: 4, retours: 2, txRet: 33, motif: "ERRC+RETR" },
];
const TRANCHES_PRIX = [
    { tranche: "< 100€", n: 42, color: "#94A3B8" },
    { tranche: "100-200€", n: 101, color: "#60A5FA" },
    { tranche: "200-400€", n: 94, color: "#3B82F6" },
    { tranche: "400-700€", n: 78, color: RED },
    { tranche: "700€+", n: 35, color: "#991B1B" },
];
const MOTIFS_RETOUR_BASE = [
    { motif: "Retour client (RETR)", n: 42, color: "#D97706", explain: "Le client se rétracte : ne convient pas/plus, mauvaise surprise à l'usage, achat compulsif regretté. Pas de panne du téléphone." },
    { motif: "Défectueux (DEFE)", n: 8, color: RED, explain: "Panne ou défaut technique constaté après achat (batterie, écran, boutons…) · contrôle qualité à l'entrée à renforcer." },
    { motif: "Erreur caisse (ERRC)", n: 1, color: "#6B7280", explain: "Erreur humaine lors de l'encaissement (mauvais article, doublon, prix) · pas un défaut produit." },
    { motif: "Annulation (ANNZ)", n: 1, color: "#7C3AED", explain: "Le client annule la vente avant tout usage réel (changement d'avis, écosystème/marque qui ne convient finalement pas) · nouveau motif apparu sur cette période, 1 seule occurrence." },
];
// name + percent ajoutés (03/07) pour le camembert : le composant PieTooltip lit d.name (besoin d'un champ
// "name", d'où l'alias vers "motif") et d.payload.percent (besoin d'un champ "percent" pré-calculé, comme les
// autres camemberts de l'appli) — sans ça le % affichait NaN.
const MOTIFS_RETOUR = MOTIFS_RETOUR_BASE.map(m => ({ ...m, name: m.motif, percent: m.n / RETOURS_NB }));
// Décodeur du champ "motif" (codes combinés type "RETR+DEFE") en explication lisible pour l'équipe.
// ⚠️ Ces codes sont les seules données de motif disponibles dans les exports EasyCash actuels :
// il n'existe pas de champ "raison détaillée" par unité vendue/retournée dans les rapports fournis.
const MOTIF_EXPLAIN = {
    RETR: "Retour client (rétractation, ne convient pas)",
    DEFE: "Défectueux (panne/défaut constaté)",
    ERRC: "Erreur de caisse",
};
function explainMotif(code) {
    if (!code)
        return "Motif non renseigné";
    return code.split("+").map(c => MOTIF_EXPLAIN[c] || c).join(" + ");
}
// ── PLATEFORMES — Orange 84100 / 30km ────────────────────────────────────────
const PLATFORMS = [
    // Format URL corrigé le 10/07 (le manager a signalé que la localisation ne fonctionnait toujours pas) :
    // l'ancien lien utilisait "location=" (singulier) et un encodage erroné (double underscore, code postal
    // manquant, un seul rayon) — testé et confirmé ne PAS filtrer par zone sur Leboncoin. Format corrigé,
    // vérifié manuellement (affiche bien un filtre "30 km" actif sur la page) : "locations=" (pluriel),
    // Ville_CodePostal__latitude_longitude_rayonMetres_rayonMetres. Coordonnées Orange 84100 : 44.1348/4.8064.
    { id: "lbc", label: "Leboncoin", short: "LBC", color: "#FF6B35", note: "30km · Orange 84100", url: q => `https://www.leboncoin.fr/recherche?text=${encodeURIComponent(q)}&locations=Orange_84100__44.1348_4.8064_30000_30000` },
    { id: "bm", label: "BackMarket", short: "BM", color: "#1C1C1C", url: q => `https://www.backmarket.fr/fr-fr/search?q=${encodeURIComponent(q)}` },
    { id: "fb", label: "Marketplace", short: "FB", color: "#1877F2", url: q => `https://www.facebook.com/marketplace/search/?query=${encodeURIComponent(q)}` },
    { id: "ebay", label: "eBay", short: "eBay", color: "#E53238", url: q => `https://www.ebay.fr/sch/i.html?_nkw=${encodeURIComponent(q)}` },
];
// ── COMPOSANTS ────────────────────────────────────────────────────────────────
// Logomark EasyCash (le vrai : silhouette en cœur formée de deux chevrons pointant vers le bas) + vrai slogan.
// Logo affiché en en-tête de l'APPLICATION elle-même (pas l'étiquette de prix physique du magasin, qui a
// son propre rendu séparé dans labelHTML et garde bien "EASYCASH", la vraie marque du magasin). Corrigé 10/07
// (demande manager : "même le nom de l'appli c'est pas EasyCash mais EasyPulse") : le logiciel s'appelle
// EasyPulse, EasyCash reste le nom du magasin/de l'activité qu'il sert à gérer.
function Logo() {
    return (React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10 } },
        React.createElement("svg", { width: "30", height: "27", viewBox: "0 0 100 90" },
            React.createElement("path", { d: "M50 90 L10 45 L30 10 L50 30 L70 10 L90 45 Z", fill: WHITE })),
        React.createElement("div", null,
            React.createElement("div", { style: { fontWeight: 900, fontSize: 19, color: WHITE, letterSpacing: "0.5px", lineHeight: 1 } }, "EASYPULSE"),
            React.createElement("div", { style: { fontSize: 9, color: "rgba(255,255,255,0.7)", letterSpacing: "1.5px", textTransform: "uppercase" } }, "Gestion EasyCash"))));
}
// Ombre à deux couches (contact + ambiante) au lieu d'une seule ombre plate — rendu plus soigné/"pro",
// standard sur les dashboards SaaS premium (ajouté 03/07, demande manager : "rend l'appli plus pro").
function Card({ children, style = {}, id, className }) {
    return React.createElement("div", { id: id, className: className, style: { background: WHITE, borderRadius: 14, border: "1px solid rgba(17,24,39,0.07)", boxShadow: "0 1px 2px rgba(17,24,39,0.04), 0 6px 16px rgba(17,24,39,0.05)", padding: 20, ...style } }, children);
}
function SectionTitle({ children, color = RED }) {
    return React.createElement("div", { style: { fontWeight: 800, fontSize: 14, color, marginBottom: 14, display: "flex", alignItems: "center", gap: 8 } }, children);
}
// Bandeau d'explication court par défaut, avec un détail dépliable si besoin — évite les pavés de texte
// systématiques en haut de chaque onglet (ajouté 01/07 pour rendre l'appli plus lisible).
function InfoBox({ icon = "ℹ️", short, full, bg = "#EFF6FF", border = "#BFDBFE", color = "#1E40AF" }) {
    const [open, setOpen] = useState(false);
    return React.createElement("div", { style: { background: bg, border: `1px solid ${border}`, borderRadius: 12, padding: "10px 16px", marginBottom: 16, fontSize: 12, color } },
        React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            React.createElement("span", { style: { flex: 1 } },
                icon,
                " ",
                short),
            full && React.createElement("button", { onClick: () => setOpen(o => !o), style: { background: "none", border: "none", color, fontWeight: 800, fontSize: 11, cursor: "pointer", whiteSpace: "nowrap", textDecoration: "underline" } }, open ? "masquer" : "détails")),
        open && full && React.createElement("div", { style: { marginTop: 8, paddingTop: 8, borderTop: `1px solid ${border}` } }, full));
}
function KPI({ icon, label, value, sub, color, small = false }) {
    return (React.createElement(Card, { style: { display: "flex", gap: 14, alignItems: "center" } },
        React.createElement("div", { style: { fontSize: small ? 22 : 28, background: "#F5F5F5", borderRadius: 12, width: small ? 46 : 54, height: small ? 46 : 54, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } }, icon),
        React.createElement("div", null,
            React.createElement("div", { style: { fontSize: small ? 18 : 24, fontWeight: 900, color, lineHeight: 1 } }, value),
            React.createElement("div", { style: { fontSize: 12, fontWeight: 700, color: "#1A1A1A", marginTop: 2 } }, label),
            sub && React.createElement("div", { style: { fontSize: 11, color: "#888", marginTop: 1 } }, sub))));
}
function GradePill({ grade, size = "sm" }) {
    const fs = size === "lg" ? 14 : 11, pd = size === "lg" ? "7px 14px" : "3px 9px";
    if (!grade)
        return React.createElement("span", { style: { background: "#F3F4F6", color: "#9CA3AF", border: "1px solid #E5E7EB", borderRadius: 20, padding: pd, fontSize: fs, fontWeight: 800, display: "inline-flex", alignItems: "center", gap: 4 } }, "Grade");
    const g = GRADES[grade] || GRADES.D;
    return React.createElement("span", { style: { background: g.bg, color: g.color, border: `1px solid ${g.dot}44`, borderRadius: 20, padding: pd, fontSize: fs, fontWeight: 800, display: "inline-flex", alignItems: "center", gap: 4 } },
        React.createElement("span", { style: { width: size === "lg" ? 8 : 5, height: size === "lg" ? 8 : 5, borderRadius: "50%", background: g.dot, flexShrink: 0 } }),
        "Grade ",
        grade);
}
// Badge SKU (ajouté 01/07) — centré à la fois horizontalement ET verticalement via inline-flex + lineHeight:1,
// quel que soit le contexte parent (grille, flex, cellule de tableau). Avant, le texte pouvait paraître décalé
// dans la pastille noire selon l'endroit où elle s'affichait.
function SkuBadge({ sku, size = 11 }) {
    return React.createElement("span", { style: { background: "#1A1A1A", color: WHITE, borderRadius: 6, padding: size <= 10 ? "3px 7px" : "4px 9px", fontSize: size, fontWeight: 900, lineHeight: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap" } }, sku);
}
function BrandBadge({ brand }) {
    return React.createElement("span", { style: { background: BRAND_C[brand] || "#888", color: "#fff", borderRadius: 6, padding: "2px 8px", fontSize: 10, fontWeight: 800 } }, brand);
}
// Badges dédiés à l'onglet Fournisseurs (ajoutés 09/07, refonte demandée par le manager pour rendre l'onglet
// "plus propre, intuitif, facile à manier" ; renforcés 09/07 2e passe suite à l'ajout de Recommerce et à la
// demande explicite "je veux vrmt savoir quel fournisseur est qui") : SourceBadge distingue les 3 fournisseurs
// d'un coup d'œil (pastille pleine couleur + nom complet, jamais juste une couleur nue) ; FournGradeTva sépare
// le grade et le régime de TVA (jusqu'ici affichés en une seule chaîne "Grade A | Classique (non marge)", peu
// lisible) en 2 petites puces distinctes — le badge TVA utilise volontairement des teintes neutres (slate/teal)
// différentes des 3 couleurs fournisseurs, pour ne jamais laisser croire que la couleur indique le fournisseur.
// Aucune fusion/conversion des échelles de grade entre fournisseurs (cf. méthodologie dans le commentaire ci-dessus).
const SOURCE_C = { DIPLI: "#D97706", FOXWAY: "#2563EB", RECOMMERCE: "#7C3AED" };
const SOURCE_LABEL = { DIPLI: "Dipli", FOXWAY: "Foxway", RECOMMERCE: "Recommerce" };
function SourceBadge({ source, big }) {
    const c = SOURCE_C[source] || "#888";
    const label = SOURCE_LABEL[source] || source;
    return React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: big ? 7 : 5, background: c, color: WHITE, borderRadius: 20, padding: big ? "6px 14px" : "3px 10px", fontSize: big ? 13 : 10.5, fontWeight: 800, letterSpacing: "0.2px", whiteSpace: "nowrap", boxShadow: `0 1px 4px ${c}66` } },
        React.createElement("span", { style: { width: big ? 7 : 6, height: big ? 7 : 6, borderRadius: "50%", background: "rgba(255,255,255,0.85)" } }),
        label);
}
// Détermine la catégorie de régime TVA ("TVA classique" vs "TVA marge") à partir d'une chaîne combinée
// "Grade X | <régime tel qu'écrit par le fournisseur>". Centralisé ici (09/07, demande manager "faut que tu
// fasses la différence entre tva classique et tva sur marge") pour que le badge ET les filtres par catégorie
// (vue Stock par fournisseur, Comparatif détaillé) utilisent exactement la même règle de détection, quelle
// que soit la formulation d'origine ("Tva classique" / "Classique (non marge)" / "Tva sur marge" / "Marge (VM)").
function tvaCategorieFromGradeTva(gradeTva) {
    if (!gradeTva)
        return null;
    const tva = gradeTva.includes(" | ") ? gradeTva.split(" | ")[1] : gradeTva;
    const isMarge = /marge/i.test(tva) && !/non marge/i.test(tva);
    return isMarge ? "TVA marge" : "TVA classique";
}
function FournGradeTva({ gradeTva }) {
    if (!gradeTva || gradeTva === "—")
        return React.createElement("span", { style: { fontSize: 11, color: "#ccc" } }, "\u2014");
    const [grade, tva] = gradeTva.split(" | ");
    const isMarge = tvaCategorieFromGradeTva(gradeTva) === "TVA marge";
    return React.createElement("span", { style: { display: "inline-flex", gap: 5, alignItems: "center", flexWrap: "wrap" } },
        React.createElement("span", { style: { background: "#F3F4F6", color: "#374151", border: "1px solid #E5E7EB", borderRadius: 20, padding: "2px 8px", fontSize: 10.5, fontWeight: 800, whiteSpace: "nowrap" } }, grade),
        React.createElement("span", { title: tva, style: { background: isMarge ? "#F0FDFA" : "#F1F5F9", color: isMarge ? "#0F766E" : "#334155", border: `1px solid ${isMarge ? "#99F6E4" : "#CBD5E1"}`, borderRadius: 20, padding: "2px 8px", fontSize: 9.5, fontWeight: 700, whiteSpace: "nowrap" } }, isMarge ? "TVA marge" : "TVA classique"));
}
// Légende fournisseurs affichée en tête de l'onglet : cartes couleur + nom + description courte, pour lever
// toute ambiguïté sur "quel fournisseur est qui" avant même de lire le détail des offres.
const SOURCE_DESC = {
    DIPLI: "Grades A/B/C/Mixte/Neuf · TVA classique ou sur marge",
    FOXWAY: "Le plus gros catalogue · grades A+ à C, Swap, Brand New",
    RECOMMERCE: "Grades A (Premium) / B (Eco) uniquement · classique ou marge",
};
function SupplierLegend({ counts, onPick }) {
    return React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px,1fr))", gap: 10, marginBottom: 16 } }, ["DIPLI", "FOXWAY", "RECOMMERCE"].map(s => {
        const c = SOURCE_C[s];
        return React.createElement("div", { key: s, onClick: onPick ? () => onPick(s) : undefined, className: onPick ? "ec-row-hover" : undefined, style: { background: WHITE, border: `1.5px solid ${c}33`, borderLeft: `5px solid ${c}`, borderRadius: 12, padding: "11px 14px", display: "flex", flexDirection: "column", gap: 5, cursor: onPick ? "pointer" : "default" } },
            React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" } },
                React.createElement(SourceBadge, { source: s, big: true }),
                React.createElement("span", { style: { fontSize: 11, color: "#999", fontWeight: 700 } },
                    counts[s] || 0,
                    " offre(s)")),
            React.createElement("div", { style: { fontSize: 10.5, color: "#888", lineHeight: 1.4 } }, SOURCE_DESC[s]),
            onPick && React.createElement("div", { style: { fontSize: 10, color: c, fontWeight: 800, marginTop: 2 } },
                "\uD83D\uDC49 Voir tout le stock ",
                SOURCE_LABEL[s]));
    }));
}
function PlatformLinks({ query, mini = false }) {
    return React.createElement("div", { style: { display: "flex", gap: 5, flexWrap: "wrap" } }, PLATFORMS.map(p => React.createElement("a", { key: p.id, href: p.url(query), target: "_blank", rel: "noreferrer", title: p.note || p.label, style: { background: p.color, color: "#fff", borderRadius: 6, padding: mini ? "3px 9px" : "6px 12px", fontSize: mini ? 10 : 12, fontWeight: 700, textDecoration: "none", display: "flex", alignItems: "center", gap: 3 } },
        mini ? p.short : p.label,
        p.note && !mini && React.createElement("span", { style: { background: "rgba(255,255,255,0.25)", borderRadius: 4, padding: "1px 4px", fontSize: 9 } }, "\uD83D\uDCCD30km"))));
}
// ── ÉTIQUETTE (refait 02/07 sur le vrai modèle EasyCash, à partir des photos fournies) ───────────────────
// Reproduit la vraie étiquette de rayon : marque/modèle/capacité, QR + gencode, pastille grade colorée,
// prix en gros avec centimes en exposant, et bandeau "GARANTIE 2 ANS". Le SKU = le gencode réel, taper
// 12 chiffres à la caisse rapide est lent — le QR permet de scanner directement à la place.
// Le QR est généré via une image externe (api.qrserver.com) : nécessite une connexion internet au moment
// de l'impression (comme les liens Leboncoin/eBay déjà utilisés ailleurs dans l'appli).
//
// Champs techniques (photo, écran, DAS, batterie) : ces informations ne sont PAS dans nos données de
// vente/stock (ce sont des caractéristiques du MODÈLE, pas de la vente) — donc pas question de les
// inventer. Le bouton "Étiquette" ouvre un éditeur où l'équipe les renseigne à la main avant impression ;
// l'appli s'en souvient ensuite par modèle (mémorisé sur cet appareil) pour ne pas avoir à retaper à
// chaque unité identique.
// Découpe la référence en "modèle" (sans la marque ni la capacité) + "capacité" — ex.
// "APPLE IPHONE 17 PRO ARGENT 256 GO" → modèle "IPHONE 17 PRO ARGENT", capacité "256 Go".
// Garde la couleur dans le modèle (pas de liste de couleurs à deviner, donc pas de risque de mal étiqueter).
function refParts(p) {
    const storageMatch = p.ref.match(/(\d+)\s*GO$/i);
    const storage = storageMatch ? `${storageMatch[1]} Go` : "";
    const model = p.ref.replace(new RegExp("^" + p.brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*", "i"), "").replace(/\s*\d+\s*GO$/i, "").trim();
    return { model, storage };
}
// Clé de mémorisation des caractéristiques par modèle (sans la capacité, qui ne change pas la fiche technique)
function modelKey(p) { return `${p.brand} ${refParts(p).model}`; }
// Nos données stockent le modèle en MAJUSCULES (ex. "IPHONE 14 PRO MAX") — la vraie étiquette l'affiche en
// casse normale ("iPhone 14 Pro Max"). Pure mise en forme du texte existant, aucune donnée inventée.
function toDisplayCase(model) {
    return model.split(" ").map(w => {
        if (/^IPHONE$/i.test(w))
            return "iPhone";
        if (/^\d/.test(w))
            return w; // "14", "5G", "256GO" etc. : on ne touche pas aux tokens qui commencent par un chiffre
        return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    }).join(" ");
}
// Format DAS/W-Kg à 3 décimales comme sur l'étiquette réelle (ex. "0.990"), sans inventer de valeur.
function fmtDas(v) {
    const n = Number(String(v).replace(",", "."));
    return isFinite(n) && v !== "" ? n.toFixed(3) : v;
}
// Batterie : peut être un pourcentage OU littéralement "N.C." (non communiqué) comme sur la vraie étiquette.
function fmtBatterie(v) {
    if (!v)
        return "N.C.";
    if (/^n\.?c\.?$/i.test(String(v).trim()))
        return "N.C.";
    return `${v} %`;
}
// Version "attractive client" (ajoutée 02/07, à la demande du manager) : on garde toutes les infos réelles
// de l'étiquette authentique (marque/modèle/QR/gencode/grade/specs/garantie), mais avec un bandeau de marque,
// plus de hiérarchie visuelle sur le prix, et l'affichage d'une promo (prix barré) quand une baisse de prix
// a réellement été appliquée dans l'onglet Durée en rayon — jamais un prix ou un pourcentage inventé.
function labelHTML(p, f) {
    const qr = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${p.gc}`;
    const { model, storage } = refParts(p);
    const modelDisp = toDisplayCase(model);
    const prix = Number(f.prixVente) || 0;
    const [entier, decimales] = prix.toFixed(2).split(".");
    const gInfo = GRADES[f.grade] || GRADES.A;
    const gradeLabel = gInfo.label.toUpperCase();
    const prixAvant = f.afficherPromo && f.prixAvant ? Number(f.prixAvant) : null;
    const isPromo = prixAvant && prixAvant > prix;
    const pctBaisse = isPromo ? Math.round((1 - prix / prixAvant) * 100) : 0;
    return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Étiquette ${p.sku}</title><style>
    *{box-sizing:border-box;}
    body{font-family:Arial,Helvetica,sans-serif;margin:0;padding:14px;background:#EFEFEF;}
    .label{width:620px;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.12);}
    .head{background:linear-gradient(120deg,${RED},${RED2});padding:8px 16px;display:flex;align-items:center;gap:7px;}
    .head .logo{width:16px;height:16px;background:#fff;border-radius:4px 4px 4px 0;transform:rotate(45deg);flex-shrink:0;}
    .head .word{color:#fff;font-weight:900;font-size:13px;letter-spacing:0.4px;}
    .head .tag{color:rgba(255,255,255,0.85);font-size:9px;font-weight:700;letter-spacing:0.3px;margin-left:auto;}
    .body{padding:14px 16px 12px;}
    .top{display:flex;justify-content:space-between;gap:16px;}
    .brand{font-size:19px;font-weight:900;letter-spacing:0.3px;color:#1A1A1A;}
    .model{font-size:20px;font-weight:800;margin-top:2px;line-height:1.2;color:#1A1A1A;}
    .storage{display:inline-block;font-size:13px;font-weight:800;margin-top:5px;background:#F3F4F6;color:#444;padding:2px 9px;border-radius:6px;}
    .local{display:flex;align-items:center;gap:4px;font-size:11px;font-weight:700;color:#444;margin-top:7px;}
    .specs{margin-top:10px;font-size:12px;line-height:1.9;color:#333;}
    .specs .row{display:flex;align-items:center;gap:6px;}
    .specs .ico{width:15px;text-align:center;flex-shrink:0;}
    .specs b{font-weight:800;color:#111;}
    .tiny{font-size:8px;color:#aaa;margin-top:7px;}
    .right{text-align:right;flex-shrink:0;display:flex;flex-direction:column;align-items:flex-end;}
    .gencode{font-size:11px;font-weight:800;letter-spacing:0.3px;color:#888;margin-bottom:6px;}
    .qrbadgerow{display:flex;align-items:flex-start;gap:8px;justify-content:flex-end;}
    .qrbox{background:#fff;border:1px solid #EEE;border-radius:8px;padding:4px;}
    .qr{width:62px;height:62px;display:block;}
    .badge{background:${gInfo.dot};color:#fff;border-radius:20px;padding:5px 11px;font-size:11px;font-weight:800;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;margin-top:3px;box-shadow:0 1px 3px rgba(0,0,0,0.15);}
    .pricebox{margin-top:10px;background:${isPromo ? "#FEF2F2" : "#FFF7F0"};border:1.5px solid ${isPromo ? "#FCA5A5" : "#FCD9B8"};border-radius:12px;padding:9px 14px 8px;min-width:150px;}
    .promorow{display:flex;align-items:center;justify-content:flex-end;gap:6px;margin-bottom:2px;}
    .oldprice{font-size:14px;color:#999;text-decoration:line-through;font-weight:700;}
    .promopct{background:${RED};color:#fff;font-size:10px;font-weight:900;border-radius:5px;padding:2px 6px;letter-spacing:0.2px;}
    .price{font-weight:900;color:${isPromo ? RED : "#1A1A1A"};line-height:1;}
    .price .int{font-size:40px;}
    .price sup{font-size:18px;position:relative;top:-15px;}
    .price .eur{font-size:25px;}
    .bottom{background:#1A1A1A;color:#fff;display:flex;align-items:center;justify-content:center;gap:6px;padding:8px;font-weight:800;font-size:12.5px;letter-spacing:0.4px;}
    .bottom .shield{font-size:14px;}
    @media print{body{padding:0;background:#fff;}.label{box-shadow:none;}}
  </style></head><body>
    <div class="label">
      <div class="head"><div class="logo"></div><div class="word">EASYCASH</div><div class="tag">L'OCCASION DE CHANGER</div></div>
      <div class="body">
      <div class="top">
        <div class="left">
          <div class="brand">${p.brand}</div>
          <div class="model">${modelDisp}</div>
          ${storage ? `<div class="storage">${storage}</div>` : ""}
          ${f.achatLocal ? `<div class="local">📍 Acheté en local</div>` : ""}
          <div class="specs">
            ${f.mpx ? `<div class="row"><span class="ico">📷</span>Appareil photo princ. : <b>${f.mpx} Mpx</b></div>` : ""}
            ${f.ecran ? `<div class="row"><span class="ico">📱</span>Taille d'écran : <b>${f.ecran} "</b></div>` : ""}
            ${f.dasTronc ? `<div class="row"><span class="ico">📡</span>DAS tronc : <b>${fmtDas(f.dasTronc)} W/Kg</b></div>` : ""}
            ${f.dasMembre ? `<div class="row"><span class="ico">📡</span>DAS membre : <b>${fmtDas(f.dasMembre)} W/Kg</b></div>` : ""}
            <div class="row"><span class="ico">🔋</span>Batterie : <b>${fmtBatterie(f.batterie)}</b>${f.batterieNeuve ? " - Batterie neuve" : ""}</div>
          </div>
          ${(f.dasTronc || f.dasMembre) ? `<div class="tiny">tronc : ${f.dasTronc ? fmtDas(f.dasTronc) : "?"} W/Kg, membre : ${f.dasMembre ? fmtDas(f.dasMembre) : "?"} W/Kg</div>` : ""}
        </div>
        <div class="right">
          <div class="gencode">${p.gc}</div>
          <div class="qrbadgerow">
            <div class="qrbox"><img class="qr" src="${qr}"/></div>
            <div class="badge">${gradeLabel} ✔</div>
          </div>
          <div class="pricebox">
            ${isPromo ? `<div class="promorow"><span class="oldprice">${prixAvant.toFixed(2).replace(".", ",")}€</span><span class="promopct">-${pctBaisse}%</span></div>` : ""}
            <div class="price"><span class="int">${entier}</span><sup>,${decimales}</sup> <span class="eur">€</span></div>
          </div>
        </div>
      </div>
      </div>
      <div class="bottom"><span class="shield">🛡️</span> GARANTIE 2 ANS</div>
    </div>
  </body></html>`;
}
function imprimerEtiquette(p, f) {
    const w = window.open("", "_blank", "width=780,height=560");
    // Le popup peut être bloqué par le navigateur (bloqueur de pop-up) : sans ce garde-fou, la ligne
    // suivante plante silencieusement (w est null) et rien ne se passe côté utilisateur — corrigé 02/07.
    if (!w) {
        window.alert("Le navigateur a bloqué la fenêtre d'impression. Autorise les pop-ups pour ce site puis réessaie.");
        return;
    }
    w.document.write(labelHTML(p, f));
    w.document.close();
    // Corrigé 02/07 : affecter w.onload APRÈS document.write()/close() ne marche pas de façon fiable — sur
    // une fenêtre about:blank réécrite via document.write, l'évènement "load" se déclenche en général de
    // façon synchrone PENDANT document.close(), donc le handler onload assigné juste après n'est jamais
    // appelé et l'impression ne partait jamais (bug confirmé : à ce stade w.document.readyState vaut déjà
    // "complete"). On imprime directement après un court délai (même approche que exportPDF, qui fonctionne).
    setTimeout(() => { w.focus(); w.print(); }, 300);
}
// Éditeur d'étiquette (ajouté 02/07) — aperçu en direct (iframe) + champs modifiables avant impression,
// comme demandé : rien ne part à l'imprimante sans être passé par cet écran. Pas de hooks ici (état géré
// par App()), donc pas de souci de Rules of Hooks même monté/démonté à la demande.
function LabelEditorModal({ p, f, setF, onPrint, onClose }) {
    const upd = (k, v) => setF(prev => ({ ...prev, [k]: v }));
    const fieldStyle = { width: "100%", border: "1px solid #E5E7EB", borderRadius: 8, padding: "7px 10px", fontSize: 13, marginTop: 3, outline: "none" };
    const labelStyle = { fontSize: 10, fontWeight: 800, color: "#888", textTransform: "uppercase", letterSpacing: "0.3px" };
    return React.createElement("div", { className: "ec-modal-bg", style: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 210, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "40px 16px", overflowY: "auto", backdropFilter: "blur(4px)" }, onClick: e => { if (e.target === e.currentTarget)
            onClose(); } },
        React.createElement("div", { className: "ec-modal-card", style: { background: WHITE, borderRadius: 20, width: "100%", maxWidth: 780, boxShadow: "0 24px 80px rgba(0,0,0,0.3)", overflow: "hidden" } },
            React.createElement("div", { style: { background: `linear-gradient(135deg,${RED},${RED2})`, padding: "14px 20px", display: "flex", alignItems: "center", justifyContent: "space-between" } },
                React.createElement("div", { style: { color: WHITE, fontWeight: 800, fontSize: 14 } },
                    "\uD83C\uDFF7\uFE0F \u00C9tiquette \u00B7 ",
                    p.sku),
                React.createElement("button", { onClick: onClose, style: { background: "rgba(255,255,255,0.2)", border: "none", borderRadius: 8, color: WHITE, fontSize: 16, cursor: "pointer", padding: "6px 10px" } }, "\u2715")),
            React.createElement("div", { style: { padding: 20 } },
                React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 10 } }, "Aper\u00E7u en direct \u00B7 modifie les champs ci-dessous puis imprime. Photo/\u00E9cran/DAS ne sont pas dans nos donn\u00E9es de vente : \u00E0 compl\u00E9ter manuellement (l'appli s'en souvient ensuite pour ce mod\u00E8le)."),
                React.createElement("div", { style: { border: "1px solid #E5E7EB", borderRadius: 10, overflow: "hidden", marginBottom: 16, background: "#FAFAFA" } },
                    React.createElement("iframe", { title: "Aper\u00E7u \u00E9tiquette", srcDoc: labelHTML(p, f), style: { width: "100%", height: 340, border: "none", display: "block" } })),
                React.createElement("div", { className: "grid-c2", style: { gap: 10 } },
                    React.createElement("div", null,
                        React.createElement("label", { style: labelStyle }, "Grade"),
                        React.createElement("select", { value: f.grade, onChange: e => upd("grade", e.target.value), style: fieldStyle }, ["A", "B", "C", "D"].map(g => React.createElement("option", { key: g, value: g },
                            g,
                            " \u00B7 ",
                            GRADES[g].label)))),
                    React.createElement("div", null,
                        React.createElement("label", { style: labelStyle }, "Prix de vente actuel (\u20AC)"),
                        React.createElement("input", { type: "number", value: f.prixVente, onChange: e => upd("prixVente", e.target.value), style: fieldStyle })),
                    f.prixAvant ? React.createElement(React.Fragment, null,
                        React.createElement("div", null,
                            React.createElement("label", { style: labelStyle }, "Prix avant baisse (\u20AC)"),
                            React.createElement("input", { type: "number", value: f.prixAvant, onChange: e => upd("prixAvant", e.target.value), style: fieldStyle })),
                        React.createElement("div", { style: { display: "flex", alignItems: "flex-end", paddingBottom: 9 } },
                            React.createElement("label", { style: { display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, cursor: "pointer" } },
                                React.createElement("input", { type: "checkbox", checked: f.afficherPromo, onChange: e => upd("afficherPromo", e.target.checked) }),
                                " \uD83C\uDFF7\uFE0F Afficher le prix barr\u00E9 (promo)"))) : null,
                    React.createElement("div", null,
                        React.createElement("label", { style: labelStyle }, "Appareil photo princ. (Mpx)"),
                        React.createElement("input", { value: f.mpx, onChange: e => upd("mpx", e.target.value), placeholder: "ex: 48", style: fieldStyle })),
                    React.createElement("div", null,
                        React.createElement("label", { style: labelStyle }, "Taille d'\u00E9cran (pouces)"),
                        React.createElement("input", { value: f.ecran, onChange: e => upd("ecran", e.target.value), placeholder: 'ex: 6.7', style: fieldStyle })),
                    React.createElement("div", null,
                        React.createElement("label", { style: labelStyle }, "DAS tronc (W/Kg)"),
                        React.createElement("input", { value: f.dasTronc, onChange: e => upd("dasTronc", e.target.value), placeholder: "ex: 0.990", style: fieldStyle })),
                    React.createElement("div", null,
                        React.createElement("label", { style: labelStyle }, "DAS membre (W/Kg)"),
                        React.createElement("input", { value: f.dasMembre, onChange: e => upd("dasMembre", e.target.value), placeholder: "ex: 2.990", style: fieldStyle })),
                    React.createElement("div", null,
                        React.createElement("label", { style: labelStyle }, "Batterie (% ou \"N.C.\")"),
                        React.createElement("input", { value: f.batterie, onChange: e => upd("batterie", e.target.value), placeholder: 'ex: 100 ou N.C.', style: fieldStyle })),
                    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 18, marginTop: 20 } },
                        React.createElement("label", { style: { display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, cursor: "pointer" } },
                            React.createElement("input", { type: "checkbox", checked: f.batterieNeuve, onChange: e => upd("batterieNeuve", e.target.checked) }),
                            " Batterie neuve"),
                        React.createElement("label", { style: { display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, cursor: "pointer" } },
                            React.createElement("input", { type: "checkbox", checked: f.achatLocal, onChange: e => upd("achatLocal", e.target.checked) }),
                            " \uD83D\uDCCD Achet\u00E9 en local"))),
                React.createElement("button", { onClick: onPrint, style: { marginTop: 18, width: "100%", background: RED, color: WHITE, border: "none", borderRadius: 10, padding: "13px", fontWeight: 800, fontSize: 14, cursor: "pointer" } }, "\uD83D\uDDA8\uFE0F Imprimer l'\u00E9tiquette"))));
}
function PrintLabelBtn({ p, mini = false, onClick }) {
    return React.createElement("button", { onClick: () => onClick(p), title: "Personnaliser et imprimer l'\u00E9tiquette", style: { background: "#F0F0F0", color: "#666", border: "none", borderRadius: 6, padding: mini ? "3px 9px" : "6px 12px", fontSize: mini ? 10 : 12, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 3 } }, "\uD83C\uDFF7\uFE0F \u00C9tiquette");
}
// Scanner QR caméra (ajouté 01/07, corrigé 01/07 pour ne dépendre d'aucun paquet à installer) — ferme la
// boucle avec l'étiquette imprimée ci-dessus : au lieu de taper le SKU/gencode à la main en Caisse rapide,
// on scanne directement l'étiquette collée sur le téléphone. Utilise l'API native du navigateur
// (BarcodeDetector) au lieu d'une librairie externe — rien à installer, mais disponible seulement sur
// Chrome/Edge (desktop et Android) : pas encore supporté par Safari/iOS à ce jour. Si le navigateur ne
// supporte pas cette API, un message clair s'affiche et la saisie manuelle du SKU reste toujours possible.
// Composant à part (pas dans l'IIFE d'un onglet) : ses hooks sont donc appelés normalement à chaque
// montage/démontage — il n'existe que pendant que l'utilisateur scanne, sans toucher aux Rules of Hooks
// de App(). Nécessite aussi l'autorisation caméra du navigateur (HTTPS obligatoire, sauf localhost).
function QrScannerBox({ onDetect, onClose }) {
    const videoRef = useRef(null);
    const [error, setError] = useState(null);
    useEffect(() => {
        if (!("BarcodeDetector" in window)) {
            setError("Scanner non disponible sur ce navigateur (fonctionne sur Chrome/Edge récents, pas encore sur Safari/iOS) · utilise la saisie manuelle du SKU ci-dessus.");
            return;
        }
        let raf, stream, stopped = false;
        const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
        (async () => {
            try {
                stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
                if (stopped) {
                    stream.getTracks().forEach(t => t.stop());
                    return;
                }
                videoRef.current.srcObject = stream;
                await videoRef.current.play();
                const tick = async () => {
                    if (stopped)
                        return;
                    const v = videoRef.current;
                    if (v && v.readyState === v.HAVE_ENOUGH_DATA) {
                        try {
                            const codes = await detector.detect(v);
                            if (codes && codes[0] && codes[0].rawValue) {
                                onDetect(codes[0].rawValue.trim());
                                return;
                            }
                        }
                        catch { }
                    }
                    raf = requestAnimationFrame(tick);
                };
                raf = requestAnimationFrame(tick);
            }
            catch (e) {
                setError("Caméra inaccessible · vérifie que le navigateur a l'autorisation et que le site est en HTTPS.");
            }
        })();
        return () => { stopped = true; if (raf)
            cancelAnimationFrame(raf); if (stream)
            stream.getTracks().forEach(t => t.stop()); };
    }, []);
    return (React.createElement("div", { style: { padding: "14px 20px", background: "#111" } },
        error
            ? React.createElement("div", { style: { color: "#FCA5A5", fontSize: 12, textAlign: "center", padding: "24px 10px" } },
                "\u26A0\uFE0F ",
                error)
            : React.createElement("video", { ref: videoRef, playsInline: true, muted: true, style: { width: "100%", borderRadius: 10, display: "block", maxHeight: 280, objectFit: "cover" } }),
        React.createElement("div", { style: { textAlign: "center", marginTop: 10 } },
            React.createElement("button", { onClick: onClose, style: { background: "rgba(255,255,255,0.15)", color: "#fff", border: "none", borderRadius: 8, padding: "7px 16px", fontSize: 11, fontWeight: 700, cursor: "pointer" } }, "Annuler le scan"))));
}
// Liste "vieux stock" imprimable (ajouté 01/07) — même logique de fenêtre + impression que l'étiquette QR,
// mais ici pour une liste papier à afficher/utiliser en magasin lors d'une session de liquidation.
function imprimerListeLiquidation(items, titre) {
    const date = new Date().toLocaleDateString("fr-FR");
    const lignes = items.map(p => `<tr>
      <td>${p.sku}</td><td>${p.ref}</td><td>${p.brand}</td><td>Grade ${p.grade}</td>
      <td>${p.dateAchat}</td><td>${p.jours}j</td>
      <td>${p.prixVente}€</td><td style="color:#DC2626;font-weight:800;">${prixSuggere(p)}€</td>
    </tr>`).join("");
    const w = window.open("", "_blank", "width=900,height=700");
    if (!w) {
        window.alert("Le navigateur a bloqué la fenêtre d'impression. Autorise les pop-ups pour ce site puis réessaie.");
        return;
    }
    w.document.write(`<!DOCTYPE html><html><head><title>${titre} · ${date}</title><style>
    body{font-family:Arial,sans-serif;padding:20px;color:#111;}
    h1{font-size:18px;margin-bottom:2px;}
    .sub{font-size:12px;color:#666;margin-bottom:16px;}
    table{width:100%;border-collapse:collapse;font-size:12px;}
    th{background:#1A1A1A;color:#fff;padding:6px 8px;text-align:left;text-transform:uppercase;font-size:10px;}
    td{padding:6px 8px;border-bottom:1px solid #eee;}
    tr:nth-child(even){background:#FAFAFA;}
  </style></head><body>
    <h1>${titre}</h1>
    <div class="sub">Easy Cash · Orange 84100 · Imprimé le ${date} · ${items.length} article(s)</div>
    <table><thead><tr><th>SKU</th><th>Référence</th><th>Marque</th><th>Grade</th><th>Acheté le</th><th>Âge</th><th>Prix actuel</th><th>Prix suggéré</th></tr></thead>
    <tbody>${lignes}</tbody></table>
  </body></html>`);
    w.document.close();
    // Corrigé 02/07 : même bug de course que imprimerEtiquette (onload assigné après close() ne se déclenche
    // jamais) — on imprime directement après un court délai au lieu de compter sur l'évènement onload.
    setTimeout(() => { w.focus(); w.print(); }, 300);
}
function RetourBadge({ pct }) {
    const color = pct >= 40 ? RED : pct >= 20 ? "#D97706" : "#059669";
    return React.createElement("span", { style: { background: color + "18", color, border: `1px solid ${color}33`, borderRadius: 20, padding: "2px 9px", fontSize: 11, fontWeight: 800 } },
        pct,
        "% ret.");
}
// Tooltip camembert custom — corrigé 03/07 (2e passe) : la 1re correction (passer à d.percent, le champ
// calculé par recharts) a réglé le NaN% du camembert Retours mais cassé les camemberts marque (Stock/Ventes
// par marque affichaient "0" et "0%") — ces jeux de données calculent déjà eux-mêmes leur propre "percent"
// (cf. pieGrades/pieBrands/pieVentes) et c'est CE champ-là (d.payload.percent) qu'il faut lire, pas le calcul
// interne de recharts qui n'est pas fiable ici. Donc : d.payload.percent en priorité (le vrai chiffre fourni
// par la donnée), d.percent en repli seulement si absent.
function PieTooltip({ active, payload }) {
    var _a, _b, _c;
    if (!active || !(payload === null || payload === void 0 ? void 0 : payload.length))
        return null;
    const d = payload[0];
    const pct = (_c = (_b = (_a = d.payload) === null || _a === void 0 ? void 0 : _a.percent) !== null && _b !== void 0 ? _b : d.percent) !== null && _c !== void 0 ? _c : 0;
    return React.createElement("div", { style: { background: "#1A1A1A", color: WHITE, borderRadius: 10, padding: "8px 12px", fontSize: 12, fontWeight: 700 } },
        d.name,
        React.createElement("br", null),
        React.createElement("span", { style: { color: "#FFD700" } }, d.value),
        " \u00B7 ",
        Math.round(pct * 100),
        "%");
}
function AgeBadge({ jours, statut }) {
    const cfg = statut === "VIEUX" ? { bg: "#FEF2F2", color: "#DC2626", border: "#FECACA", icon: "🔴" } :
        statut === "BAISSE" ? { bg: "#FFFBEB", color: "#D97706", border: "#FDE68A", icon: "🟡" } :
            statut === "ANTICIPATION" ? { bg: "#EFF6FF", color: "#2563EB", border: "#BFDBFE", icon: "🔵" } :
                { bg: "#ECFDF5", color: "#059669", border: "#BBF7D0", icon: "🟢" };
    return React.createElement("span", { style: { background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`, borderRadius: 20, padding: "2px 9px", fontSize: 11, fontWeight: 800 } },
        cfg.icon,
        " ",
        jours,
        "j");
}
// RotationBadge / RentabiliteBadge (ajoutés 10/07, demande manager "pour chaque téléphone avoir le % de
// rotation qui reste en magasin ainsi que sa rentabilité") : cf. rotationInfo() et STOCK[].score pour le détail
// du calcul et ses limites (échantillon historique parfois faible, disclosure "—" plutôt qu'un chiffre inventé).
function RotationBadge({ p }) {
    const { pct, delaiMoyen, nVentes } = rotationInfo(p);
    if (pct == null)
        return React.createElement("span", { title: `Moins de 3 ventes historiques pour ce modèle (${nVentes}) — estimation non affichée`, style: { fontSize: 10.5, color: "#ccc" } }, "\u2014");
    const cfg = pct < 0 ? { bg: "#FEF2F2", color: "#DC2626", border: "#FECACA" } :
        pct < 30 ? { bg: "#FFFBEB", color: "#D97706", border: "#FDE68A" } :
            { bg: "#ECFDF5", color: "#059669", border: "#BBF7D0" };
    return React.createElement("span", { title: `Délai moyen de vente pour ce modèle : ${delaiMoyen}j (sur ${nVentes} ventes historiques) · en rayon depuis ${p.jours}j`, style: { background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`, borderRadius: 20, padding: "2px 9px", fontSize: 11, fontWeight: 800, whiteSpace: "nowrap" } },
        pct > 0 ? "+" : "",
        pct,
        "%");
}
function RentabiliteBadge({ score }) {
    if (score == null)
        return React.createElement("span", { style: { fontSize: 10.5, color: "#ccc" } }, "\u2014");
    const cfg = score >= 8 ? { bg: "#ECFDF5", color: "#059669" } : score >= 6 ? { bg: "#FFFBEB", color: "#D97706" } : score >= 4 ? { bg: "#FEF2F2", color: "#E8001C" } : { bg: "#FDF2F8", color: "#7F1D1D" };
    return React.createElement("span", { style: { background: cfg.bg, color: cfg.color, borderRadius: 20, padding: "2px 9px", fontSize: 11, fontWeight: 800 } },
        score,
        "/10");
}
// Email Gmail pré-rempli
function openGmailRapport() {
    const date = new Date().toLocaleDateString("fr-FR");
    const sujet = encodeURIComponent(`[Easy Cash] Rapport Téléphonie · ${date}`);
    const vieuxList = STOCK_EN_RAYON.filter(p => p.statut === "VIEUX").sort((a, b) => b.jours - a.jours).slice(0, 10).map(p => `• ${p.sku} ${p.ref} (${p.jours}j - Grade ${p.grade})`).join("%0A");
    const baisseList = STOCK_EN_RAYON.filter(p => p.statut === "BAISSE").map(p => `• ${p.sku} ${p.ref} (${p.jours}j)`).join("%0A");
    const corps = encodeURIComponent(`Bonjour,

Voici le rapport téléphonie Easy Cash au ${date}.

📦 STOCK : ${STOCK.length} articles · Valeur ${STOCK_VAL.toLocaleString("fr-FR")}€ / Objectif 35 000€
💶 CA NET période (téléphones) : ${CA_NET_TEL.toLocaleString("fr-FR")}€ (${VENTES_BRUTES} ventes)
📈 MARGE NETTE (téléphones) : ${MARGE_NETTE_TEL.toLocaleString("fr-FR")}€
↩️ RETOURS : ${RETOURS_NB} retours · Impact CA : -${CA_RETOURS_TEL.toLocaleString("fr-FR")}€

⏱ DURÉE EN RAYON (règle TLCE) :
🔴 Côte alerte · vieux stock (≥60j) : ${AGE_VIEUX} articles
🟡 Côte accélération · à baisser (30-59j) : ${AGE_BAISSE} articles
🔵 Côte anticipation · à surveiller (15-29j) : ${AGE_ANTICIPATION} articles
🟢 OK (<15j) : ${AGE_OK} articles
Durée moyenne : ${AGE_MOY} jours

🔴 TOP ARTICLES LES PLUS ANCIENS :`);
    window.open(`https://mail.google.com/mail/?view=cm&fs=1&su=${sujet}&body=${corps}%0A${vieuxList}%0A%0A🟡 A BAISSER :%0A${baisseList}%0A%0ACordialement,`, "_blank");
}
// ── SIMULATION MARCHÉ IA ──────────────────────────────────────────────────────
const MARKET_DB = {
    "IPHONE 17 PRO MAX": { lbc: { min: 950, med: 1100, max: 1280 }, bm: { min: 1020, med: 1149, max: 1299 }, fb: { min: 900, med: 1050, max: 1200 }, conseil: "Très demandé, prix stable. Vendre entre 1 050 et 1 150€." },
    "IPHONE 17 PRO": { lbc: { min: 850, med: 980, max: 1100 }, bm: { min: 900, med: 1009, max: 1150 }, fb: { min: 820, med: 950, max: 1080 }, conseil: "Forte rotation. Prix LBC souvent 5% sous BM." },
    "IPHONE 17": { lbc: { min: 650, med: 750, max: 850 }, bm: { min: 699, med: 779, max: 870 }, fb: { min: 620, med: 720, max: 820 }, conseil: "Bon volume. Viser 750-800€ grade A." },
    "IPHONE 16 PRO MAX": { lbc: { min: 700, med: 820, max: 950 }, bm: { min: 749, med: 849, max: 980 }, fb: { min: 680, med: 790, max: 920 }, conseil: "Stock élevé sur LBC. Différencier par le grade." },
    "IPHONE 16 PRO": { lbc: { min: 580, med: 670, max: 760 }, bm: { min: 619, med: 709, max: 799 }, fb: { min: 560, med: 650, max: 740 }, conseil: "Prix stable. Marge correcte sur grade B." },
    "IPHONE 16": { lbc: { min: 480, med: 560, max: 650 }, bm: { min: 519, med: 599, max: 679 }, fb: { min: 460, med: 540, max: 630 }, conseil: "Rotation rapide. Volume important sur FB Marketplace." },
    "IPHONE 15 PRO MAX": { lbc: { min: 580, med: 650, max: 740 }, bm: { min: 619, med: 689, max: 779 }, fb: { min: 550, med: 630, max: 720 }, conseil: "Marché concurrentiel. Mise en avant du grade." },
    "IPHONE 15 PRO": { lbc: { min: 480, med: 540, max: 620 }, bm: { min: 509, med: 569, max: 649 }, fb: { min: 460, med: 520, max: 600 }, conseil: "Bonne demande. Vendre rapidement grade B." },
    "IPHONE 15": { lbc: { min: 340, med: 400, max: 470 }, bm: { min: 369, med: 429, max: 499 }, fb: { min: 320, med: 380, max: 450 }, conseil: "Prix en baisse depuis iPhone 16. Vendre vite." },
    "IPHONE 14 PRO MAX": { lbc: { min: 420, med: 490, max: 570 }, bm: { min: 449, med: 519, max: 599 }, fb: { min: 400, med: 470, max: 550 }, conseil: "Demande soutenue. Bon grade A." },
    "IPHONE 14 PRO": { lbc: { min: 350, med: 410, max: 480 }, bm: { min: 379, med: 439, max: 509 }, fb: { min: 330, med: 390, max: 460 }, conseil: "Attention grade C · prix chute sous 300€." },
    "IPHONE 14": { lbc: { min: 260, med: 300, max: 360 }, bm: { min: 279, med: 319, max: 389 }, fb: { min: 240, med: 280, max: 340 }, conseil: "Marché saturé. Viser LBC zone locale." },
    "IPHONE 13 PRO MAX": { lbc: { min: 330, med: 390, max: 460 }, bm: { min: 359, med: 419, max: 489 }, fb: { min: 310, med: 370, max: 440 }, conseil: "Encore demandé. Marge raisonnable grade B." },
    "IPHONE 13 PRO": { lbc: { min: 280, med: 330, max: 400 }, bm: { min: 309, med: 359, max: 429 }, fb: { min: 260, med: 310, max: 380 }, conseil: "Bonne rotation. Vendre en moins de 15j." },
    "IPHONE 13": { lbc: { min: 200, med: 240, max: 290 }, bm: { min: 219, med: 259, max: 309 }, fb: { min: 180, med: 220, max: 270 }, conseil: "Modèle phare Easy Cash. Forte rotation." },
    "IPHONE 12 PRO MAX": { lbc: { min: 230, med: 270, max: 320 }, bm: { min: 249, med: 289, max: 349 }, fb: { min: 210, med: 250, max: 300 }, conseil: "Marché en baisse. Vendre rapidement." },
    "IPHONE 12 PRO": { lbc: { min: 190, med: 230, max: 280 }, bm: { min: 209, med: 249, max: 299 }, fb: { min: 170, med: 210, max: 260 }, conseil: "Grade B OK. Grade C difficile à vendre." },
    "IPHONE 12": { lbc: { min: 150, med: 180, max: 220 }, bm: { min: 169, med: 199, max: 239 }, fb: { min: 130, med: 160, max: 200 }, conseil: "Volume moyen. Prix stable depuis 6 mois." },
    "IPHONE 11 PRO MAX": { lbc: { min: 160, med: 200, max: 250 }, bm: { min: 179, med: 219, max: 269 }, fb: { min: 140, med: 180, max: 230 }, conseil: "Encore de la demande. Viser LBC 30km." },
    "IPHONE 11": { lbc: { min: 100, med: 130, max: 165 }, bm: { min: 119, med: 149, max: 179 }, fb: { min: 90, med: 120, max: 155 }, conseil: "Fort volume. Rotation rapide grade A/B." },
    "IPHONE XR": { lbc: { min: 80, med: 105, max: 135 }, bm: { min: 89, med: 114, max: 145 }, fb: { min: 70, med: 95, max: 125 }, conseil: "Prix plancher. Difficile à vendre grade C/D." },
    "IPHONE SE": { lbc: { min: 90, med: 115, max: 145 }, bm: { min: 99, med: 124, max: 159 }, fb: { min: 80, med: 105, max: 135 }, conseil: "Demande stable. Clientèle budget." },
    "IPHONE XS MAX": { lbc: { min: 100, med: 130, max: 165 }, bm: { min: 109, med: 139, max: 175 }, fb: { min: 90, med: 120, max: 155 }, conseil: "En déclin. Vendre vite grade C." },
    "GALAXY S26": { lbc: { min: 400, med: 470, max: 550 }, bm: { min: 429, med: 499, max: 579 }, fb: { min: 380, med: 450, max: 530 }, conseil: "Nouveau modèle. Fort intérêt." },
    "GALAXY S25": { lbc: { min: 340, med: 400, max: 470 }, bm: { min: 369, med: 429, max: 499 }, fb: { min: 320, med: 380, max: 450 }, conseil: "Bonne demande. Priorité grade A." },
    "GALAXY S24 ULTRA": { lbc: { min: 500, med: 590, max: 680 }, bm: { min: 539, med: 629, max: 719 }, fb: { min: 480, med: 570, max: 660 }, conseil: "Premium Samsung. Clientèle fidèle." },
    "GALAXY S24": { lbc: { min: 270, med: 320, max: 380 }, bm: { min: 299, med: 349, max: 409 }, fb: { min: 250, med: 300, max: 360 }, conseil: "Bon rapport qualité/prix. Volume correct." },
    "GALAXY S23 ULTRA": { lbc: { min: 380, med: 440, max: 510 }, bm: { min: 409, med: 469, max: 539 }, fb: { min: 360, med: 420, max: 490 }, conseil: "Fort taux retour historique. Vérifier état." },
    "GALAXY A53": { lbc: { min: 90, med: 115, max: 145 }, bm: { min: 99, med: 124, max: 155 }, fb: { min: 80, med: 105, max: 135 }, conseil: "Volume important. Marché local fort." },
    "GALAXY A34": { lbc: { min: 120, med: 150, max: 185 }, bm: { min: 129, med: 159, max: 199 }, fb: { min: 110, med: 140, max: 175 }, conseil: "Bonne rotation. Clientèle Samsung B." },
    "GALAXY A16": { lbc: { min: 90, med: 115, max: 145 }, bm: { min: 99, med: 124, max: 155 }, fb: { min: 80, med: 105, max: 135 }, conseil: "Entrée de gamme. Volume élevé." },
    "GALAXY Z FOLD6": { lbc: { min: 620, med: 720, max: 840 }, bm: { min: 659, med: 759, max: 879 }, fb: { min: 590, med: 690, max: 810 }, conseil: "Niche haut de gamme. Peu d'acheteurs." },
    "PIXEL 10A": { lbc: { min: 220, med: 265, max: 310 }, bm: { min: 239, med: 284, max: 329 }, fb: { min: 200, med: 245, max: 290 }, conseil: "Marché de niche. LBC local efficace." },
    "REDMI 12C": { lbc: { min: 55, med: 70, max: 90 }, bm: { min: 59, med: 74, max: 95 }, fb: { min: 45, med: 60, max: 80 }, conseil: "Entrée de gamme. Prix bas, rotation lente." },
    "HONOR 400": { lbc: { min: 300, med: 360, max: 420 }, bm: { min: 329, med: 389, max: 449 }, fb: { min: 280, med: 340, max: 400 }, conseil: "Nouveau. Peu de concurrence locale." },
    "HONOR 200": { lbc: { min: 220, med: 265, max: 310 }, bm: { min: 239, med: 284, max: 329 }, fb: { min: 200, med: 245, max: 290 }, conseil: "Bonne marge. Marché encore peu saturé." },
};
function getMarketData(ref) {
    const r = ref.toUpperCase();
    for (const [key, data] of Object.entries(MARKET_DB)) {
        if (r.includes(key))
            return data;
    }
    return null;
}
// Recherche du meilleur modèle correspondant dans un dictionnaire {clé: données} — utilisé par le
// Comparateur IA (corrigé 02/07 : l'ancienne logique matchait sur un seul mot générique de la marque,
// ex. "IPHONE", ce qui faisait retomber QUASIMENT TOUTES les recherches sur la première entrée du
// catalogue contenant ce mot — ex. "iPhone 13" affichait les prix du "iPhone 17 Pro Max"). Nouvelle
// règle : correspondance exacte en priorité, puis correspondance floue seulement si TOUS les mots de la
// clé candidate (marque + génération + variante) apparaissent dans la recherche, en préférant la clé la
// plus longue/spécifique en cas d'égalité (ex. "IPHONE 13 PRO" gagne sur "IPHONE 13" si "pro" est tapé).
function bestMarketMatch(queryRaw, dict) {
    const q = (queryRaw || "").toUpperCase().trim();
    if (!q)
        return null;
    const qWords = q.split(/\s+/).filter(Boolean);
    let bestKey = null, bestScore = 0;
    for (const key of Object.keys(dict)) {
        const k = key.toUpperCase();
        let score = 0;
        if (q === k)
            score = 1000;
        else if (q.includes(k))
            score = 500 + k.length;
        else if (k.includes(q) && q.length >= 4)
            score = 400 + q.length;
        else {
            const kWords = k.split(/\s+/).filter(Boolean);
            if (kWords.every(w => qWords.includes(w)))
                score = 200 + k.length;
        }
        if (score > bestScore) {
            bestScore = score;
            bestKey = key;
        }
    }
    return bestKey ? { key: bestKey, prices: dict[bestKey] } : null;
}
// Prix marché simulés par modèle (grade B = référence) — déplacé au niveau du module le 02/07 (à la demande
// du manager) : servait uniquement à l'intérieur de l'onglet Comparateur IA, mais il faut aussi s'en servir
// pour vérifier automatiquement la cohérence des prix affichés sur TOUT le stock (voir PRIX_INCOHERENTS
// ci-dessous), pas seulement quand on tape une recherche manuelle dans l'onglet IA.
const MARKET_PRICES = {
    "IPHONE 17 PRO MAX": { lbc: 1150, bm: 1089, fb: 1200, ebay: 1075 },
    "IPHONE 17 PRO": { lbc: 1050, bm: 980, fb: 1100, ebay: 970 },
    "IPHONE 17": { lbc: 820, bm: 769, fb: 870, ebay: 755 },
    "IPHONE 16 PRO MAX": { lbc: 870, bm: 819, fb: 920, ebay: 805 },
    "IPHONE 16 PRO": { lbc: 730, bm: 689, fb: 780, ebay: 715 },
    "IPHONE 16": { lbc: 580, bm: 549, fb: 620, ebay: 535 },
    "IPHONE 15 PRO MAX": { lbc: 680, bm: 639, fb: 720, ebay: 625 },
    "IPHONE 15 PRO": { lbc: 580, bm: 549, fb: 610, ebay: 535 },
    "IPHONE 15": { lbc: 450, bm: 419, fb: 480, ebay: 405 },
    "IPHONE 14 PRO MAX": { lbc: 530, bm: 499, fb: 560, ebay: 485 },
    "IPHONE 14 PRO": { lbc: 450, bm: 419, fb: 480, ebay: 405 },
    "IPHONE 14": { lbc: 350, bm: 329, fb: 380, ebay: 315 },
    "IPHONE 13 PRO MAX": { lbc: 420, bm: 389, fb: 450, ebay: 375 },
    "IPHONE 13 PRO": { lbc: 360, bm: 339, fb: 390, ebay: 325 },
    "IPHONE 13": { lbc: 270, bm: 249, fb: 295, ebay: 245 },
    "IPHONE 12 PRO MAX": { lbc: 290, bm: 269, fb: 310, ebay: 255 },
    "IPHONE 12 PRO": { lbc: 250, bm: 229, fb: 270, ebay: 215 },
    "IPHONE 12": { lbc: 185, bm: 169, fb: 200, ebay: 165 },
    "IPHONE 11 PRO MAX": { lbc: 220, bm: 199, fb: 240, ebay: 195 },
    "IPHONE 11 PRO": { lbc: 180, bm: 159, fb: 200, ebay: 155 },
    "IPHONE 11": { lbc: 140, bm: 125, fb: 160, ebay: 120 },
    "IPHONE XS MAX": { lbc: 130, bm: 115, fb: 145, ebay: 110 },
    "IPHONE XS": { lbc: 110, bm: 99, fb: 125, ebay: 95 },
    "IPHONE XR": { lbc: 105, bm: 95, fb: 120, ebay: 89 },
    "IPHONE SE": { lbc: 125, bm: 115, fb: 140, ebay: 109 },
    "GALAXY S26 PLUS": { lbc: 550, bm: 519, fb: 580, ebay: 505 },
    "GALAXY S25 PLUS": { lbc: 480, bm: 449, fb: 510, ebay: 435 },
    "GALAXY S25 FE": { lbc: 320, bm: 299, fb: 345, ebay: 285 },
    "GALAXY S24 ULTRA": { lbc: 580, bm: 549, fb: 610, ebay: 535 },
    "GALAXY S24": { lbc: 330, bm: 309, fb: 355, ebay: 295 },
    "GALAXY S23 ULTRA": { lbc: 420, bm: 389, fb: 450, ebay: 375 },
    "GALAXY S23 FE": { lbc: 200, bm: 185, fb: 220, ebay: 175 },
    "GALAXY S23": { lbc: 260, bm: 239, fb: 280, ebay: 225 },
    "GALAXY S22": { lbc: 190, bm: 175, fb: 210, ebay: 165 },
    "GALAXY S20 FE": { lbc: 115, bm: 105, fb: 130, ebay: 99 },
    "GALAXY S20": { lbc: 105, bm: 95, fb: 120, ebay: 89 },
    "GALAXY Z FOLD6": { lbc: 750, bm: 699, fb: 800, ebay: 685 },
    "GALAXY Z FOLD5": { lbc: 580, bm: 549, fb: 610, ebay: 525 },
    "GALAXY A54": { lbc: 170, bm: 155, fb: 185, ebay: 149 },
    "GALAXY A53": { lbc: 130, bm: 119, fb: 145, ebay: 109 },
    "GALAXY A34": { lbc: 155, bm: 139, fb: 170, ebay: 129 },
    "GALAXY A25": { lbc: 120, bm: 109, fb: 135, ebay: 99 },
    "GALAXY A17": { lbc: 130, bm: 119, fb: 145, ebay: 109 },
    "GALAXY A16": { lbc: 115, bm: 105, fb: 130, ebay: 95 },
    "GALAXY A14": { lbc: 85, bm: 79, fb: 95, ebay: 69 },
    "GALAXY A13": { lbc: 70, bm: 65, fb: 80, ebay: 59 },
    "GALAXY A12": { lbc: 60, bm: 55, fb: 70, ebay: 49 },
    "GALAXY A06": { lbc: 75, bm: 69, fb: 85, ebay: 65 },
    "GALAXY A05S": { lbc: 85, bm: 79, fb: 95, ebay: 69 },
    "REDMI NOTE 13": { lbc: 155, bm: 139, fb: 170, ebay: 129 },
    "REDMI NOTE 12": { lbc: 135, bm: 119, fb: 150, ebay: 109 },
    "REDMI 15C": { lbc: 99, bm: 89, fb: 110, ebay: 85 },
    "REDMI 13C": { lbc: 85, bm: 79, fb: 95, ebay: 69 },
    "REDMI 12C": { lbc: 69, bm: 59, fb: 79, ebay: 55 },
    "REDMI A5": { lbc: 79, bm: 69, fb: 89, ebay: 65 },
    "PIXEL 10A": { lbc: 310, bm: 289, fb: 330, ebay: 279 },
    "PIXEL 7 PRO": { lbc: 220, bm: 199, fb: 240, ebay: 189 },
};
// Prix NEUF estimés par modèle (ajouté 03/07, demande manager : "une moyenne du neuf" dans le Comparateur
// IA) — prix constructeur / grande distribution France, TTC, pour la capacité de référence de chaque
// modèle. Comme MARKET_PRICES ci-dessus, ce sont des ESTIMATIONS (certains modèles anciens ne sont plus
// vendus neufs par le fabricant et n'ont plus qu'un prix de dernière commercialisation connu) — sert de
// repère pour situer l'occasion/le reconditionné par rapport au neuf, pas un prix boutique en temps réel.
const NEW_PRICES = {
    "IPHONE 17 PRO MAX": 1479, "IPHONE 17 PRO": 1229, "IPHONE 17": 969,
    "IPHONE 16 PRO MAX": 1379, "IPHONE 16 PRO": 1149, "IPHONE 16": 899,
    "IPHONE 15 PRO MAX": 1179, "IPHONE 15 PRO": 999, "IPHONE 15": 809,
    "IPHONE 14 PRO MAX": 999, "IPHONE 14 PRO": 869, "IPHONE 14": 729,
    "IPHONE 13 PRO MAX": 899, "IPHONE 13 PRO": 799, "IPHONE 13": 599,
    "IPHONE 12 PRO MAX": 799, "IPHONE 12 PRO": 699, "IPHONE 12": 549,
    "IPHONE 11 PRO MAX": 699, "IPHONE 11 PRO": 599, "IPHONE 11": 489,
    "IPHONE XS MAX": 549, "IPHONE XS": 479, "IPHONE XR": 429, "IPHONE SE": 489,
    "GALAXY S26 PLUS": 1109, "GALAXY S25 PLUS": 1059, "GALAXY S25 FE": 699,
    "GALAXY S24 ULTRA": 1099, "GALAXY S24": 899,
    "GALAXY S23 ULTRA": 999, "GALAXY S23 FE": 599, "GALAXY S23": 799, "GALAXY S22": 599,
    "GALAXY S20 FE": 349, "GALAXY S20": 299,
    "GALAXY Z FOLD6": 1899, "GALAXY Z FOLD5": 1399,
    "GALAXY A54": 349, "GALAXY A53": 299, "GALAXY A34": 279, "GALAXY A25": 279,
    "GALAXY A17": 249, "GALAXY A16": 199, "GALAXY A14": 179, "GALAXY A13": 149,
    "GALAXY A12": 139, "GALAXY A06": 149, "GALAXY A05S": 149,
    "REDMI NOTE 13": 249, "REDMI NOTE 12": 199, "REDMI 15C": 149, "REDMI 13C": 139,
    "REDMI 12C": 109, "REDMI A5": 99,
    "PIXEL 10A": 499, "PIXEL 7 PRO": 499,
};
const GRADE_ADJ = { A: 1.10, B: 1.00, C: 0.85, D: 0.65 };
// ── Correspondance stock ↔ modèle marché (RESTAURÉ le 03/07 : maintenant que prixVente reflète le vrai
// prix affiché en boutique — Liste_prix_de_vente_TLCE du 03/07 — comparer ce prix réel au marché redevient
// fiable ; ce n'était pas le cas avant (prixVente était une estimation par grille de marge), d'où le retrait
// temporaire de cette fonctionnalité le 03/07 matin. Correspondance stricte uniquement (mêmes mots-clés du
// modèle une fois marque/couleur/stockage retirés) pour éviter tout mélange entre modèles proches
// (ex. "iPhone 17 Pro" ne doit jamais matcher "iPhone 17 Pro Max") — même règle que bestMarketMatch, en plus
// strict : ici on n'affiche QUE du vrai stock, donc pas de tolérance sur un match approximatif.
const STOCK_BRAND_WORDS = new Set(["APPLE", "SAMSUNG", "XIAOMI", "OPPO", "MOTOROLA", "GOOGLE", "HONOR", "HUAWEI", "AUTRE"]);
const STOCK_NOISE_WORDS = new Set(["ARGENT", "AZUR", "BLACK", "BLANC", "BLEU", "CLAIR", "COSMIQUE", "CRUSH", "DARK", "DE",
    "GOLD", "GRAPHITE", "GRIS", "INTENSE", "JAUNE", "LAVANDE", "MAUVE", "MIDNIGHT", "MINUIT", "MOONLIGHT", "NATUREL", "NOIR",
    "NUIT", "OR", "ORANGE", "OUTREMER", "PACIFIQUE", "PEARL", "PERLE", "PRISME", "ROSE", "ROUGE", "SIDERAL", "SIDÉRAL",
    "STELLAIRE", "TITANE", "VERT", "VIOLET", "VOLCANIQUE", "WHITE", "ALPIN", "LUMIÈRE", "LUMIERE", "5G", "4G"]);
function stockModelTokens(ref) {
    return ref.toUpperCase().replace(/[()]/g, "").replace(/\d+\s*(GO|GB)\b/g, "")
        .split(/\s+/).filter(w => w && !STOCK_BRAND_WORDS.has(w) && !STOCK_NOISE_WORDS.has(w)).sort().join(" ");
}
function stockMatchesForKey(key) {
    const keyTokens = key.toUpperCase().split(/\s+/).filter(Boolean).sort().join(" ");
    return STOCK_EN_RAYON.filter(p => stockModelTokens(p.ref) === keyTokens);
}
// ── COHÉRENCE DES PRIX vs MARCHÉ (ajouté 02/07 soir, à la demande du manager) ───────────────────
// Constat concret qui a motivé cet ajout : en stock, l'iPhone 17 Pro Max Orange cosmique (grade B) est
// affiché à 1692€ alors que le marché simulé pour ce modèle grade B tourne autour de 1120-1130€ — soit
// +50%, un écart largement au-dessus de ce qui est raisonnable. Plutôt que de changer ce prix à l'aveugle
// (aucune source ne confirme le "bon" prix), on calcule ici, pour CHAQUE article en stock, l'écart entre
// son prix affiché et l'estimation marché ajustée à son grade, et on liste ceux qui dépassent le seuil —
// pour que l'équipe les vérifie et corrige elle-même, plutôt que de découvrir l'incohérence au hasard
// d'une recherche dans le Comparateur IA.
const SEUIL_INCOHERENCE_PCT = 25;
function estimationMarche(ref, grade) {
    const m = bestMarketMatch(ref, MARKET_PRICES);
    if (!m)
        return null;
    const vals = Object.values(m.prices);
    const avgMarket = Math.round(vals.reduce((s, v) => s + v, 0) / vals.length);
    return { modele: m.key, avgMarket, cible: Math.round(avgMarket * (GRADE_ADJ[grade] || 1)) };
}
const PRIX_INCOHERENTS = STOCK_EN_RAYON.map(p => {
    const est = estimationMarche(p.ref, p.grade);
    if (!est || !est.cible)
        return null;
    const ecart = Math.round(p.prixVente - est.cible);
    const ecartPct = pctSafe(ecart, est.cible);
    return { ...p, modeleMarche: est.modele, cibleMarche: est.cible, ecart, ecartPct };
}).filter(x => x && Math.abs(x.ecartPct) >= SEUIL_INCOHERENCE_PCT)
    .sort((a, b) => Math.abs(b.ecartPct) - Math.abs(a.ecartPct));
// Export CSV
function exportCSV() {
    const h = ["SKU", "Référence", "Marque", "Grade", "État"];
    const r = STOCK.map(p => { var _a; return [p.sku, p.ref, p.brand, p.grade, ((_a = GRADES[p.grade]) === null || _a === void 0 ? void 0 : _a.label) || ""]; });
    const csv = [h, ...r].map(x => x.join(";")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }));
    a.download = `EasyCash_Stock_${new Date().toLocaleDateString("fr-FR").replace(/\//g, "-")}.csv`;
    a.click();
}
// Export PDF
function exportPDF() {
    const date = new Date().toLocaleDateString("fr-FR", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
    const grades = ["A", "B", "C", "D"].map(g => ({ g, n: STOCK.filter(p => p.grade === g).length }));
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Rapport Easy Cash</title>
<style>body{font-family:Arial,sans-serif;color:#1A1A1A;margin:0;font-size:12px}.hdr{background:#E8001C;padding:18px 28px;color:#fff}.hdr h1{margin:0;font-size:20px;font-weight:900}.sub{font-size:10px;opacity:.8;margin-top:3px}.body{padding:20px 28px}.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:18px}.kpi{background:#F7F7F7;border:1px solid #E5E5E5;border-radius:8px;padding:10px 12px}.kv{font-size:18px;font-weight:900;color:#E8001C}.kl{font-size:10px;color:#888;margin-top:2px}table{width:100%;border-collapse:collapse;margin-bottom:14px}th{background:#E8001C;color:#fff;padding:7px 10px;text-align:left;font-size:10px}td{padding:6px 10px;border-bottom:1px solid #F0F0F0;font-size:11px}tr:nth-child(even){background:#FAFAFA}h3{font-size:12px;font-weight:800;color:#E8001C;text-transform:uppercase;margin:14px 0 8px}.grid2{display:grid;grid-template-columns:1fr 1fr;gap:14px}.footer{background:#F7F7F7;border-top:1px solid #E5E5E5;padding:10px 28px;font-size:10px;color:#888}.alert{background:#FEF2F2;border:1px solid #FECACA;border-radius:8px;padding:10px 14px;margin-bottom:12px;font-size:11px;color:#DC2626}</style>
</head><body>
<div class="hdr"><h1>EASYCASH · Rapport Téléphonie</h1><div class="sub">Généré le ${date} · Période 10/12/2025 → 07/07/2026 · Zone Orange 84100 (30km)</div></div>
<div class="body">
<div class="kpis">
<div class="kpi"><div class="kv">${STOCK_VAL.toLocaleString("fr-FR")}€</div><div class="kl">Stock actuel (${STOCK.length} unités)</div></div>
<div class="kpi"><div class="kv">${CA_NET_TEL.toLocaleString("fr-FR")}€</div><div class="kl">CA NET · ${VENTES_BRUTES} ventes</div></div>
<div class="kpi"><div class="kv">${MARGE_NETTE_TEL.toLocaleString("fr-FR")}€</div><div class="kl">Marge nette · ${Math.round(MARGE_NETTE_TEL / CA_NET_TEL * 100)}%</div></div>
<div class="kpi"><div class="kv">${Math.round(RETOURS_NB / VENTES_BRUTES * 100)}%</div><div class="kl">Taux retour · ${RETOURS_NB} retours</div></div>
</div>
<div class="alert">⚠️ CA BRUT ventes : ${CA_BRUT_TEL.toLocaleString("fr-FR")}€ · CA annulé retours : ${CA_RETOURS_TEL.toLocaleString("fr-FR")}€ · Marge perdue retours : ${MARGE_RETOURS_TEL.toLocaleString("fr-FR")}€</div>
<div class="grid2">
<div><h3>Stock par grade</h3><table><thead><tr><th>Grade</th><th>État</th><th>Qté</th><th>%</th></tr></thead><tbody>${grades.map(({ g, n }) => { var _a; return `<tr><td><b>Grade ${g}</b></td><td>${(_a = GRADES[g]) === null || _a === void 0 ? void 0 : _a.label}</td><td><b>${n}</b></td><td>${pctSafe(n, STOCK.length)}%</td></tr>`; }).join("")}</tbody></table></div>
<div><h3>Ventes par marque</h3><table><thead><tr><th>Marque</th><th>Ventes</th><th>Retours</th><th>Tx</th><th>PM</th></tr></thead><tbody>${DATA_MARQUES_VENTES.map(m => `<tr><td><b>${m.brand}</b></td><td>${m.ventes}</td><td style="color:${m.txRet >= 20 ? "#DC2626" : "#333"}">${m.retours}</td><td style="color:${m.txRet >= 20 ? "#DC2626" : "#333"};font-weight:700">${m.txRet}%</td><td>${m.pm}€</td></tr>`).join("")}</tbody></table></div>
</div>
<h3>Évolution mensuelle</h3>
<table><thead><tr><th>Mois</th><th>Ventes</th><th>Retours (séparés)</th><th>CA ventes</th><th>Marge</th><th>Tx retour</th></tr></thead><tbody>${DATA_MOIS.map(m => `<tr><td>${m.mois} 26</td><td>${m.ventes}</td><td style="color:#D97706">${m.retours}</td><td>${m.ca.toLocaleString("fr-FR")}€</td><td>${m.marge.toLocaleString("fr-FR")}€</td><td>${pctSafe(m.retours, m.ventes)}%</td></tr>`).join("")}</tbody></table>
<h3>Top produits vendus</h3>
<table><thead><tr><th>Référence</th><th>Marque</th><th>Ventes</th><th>Retours</th><th>PM vente</th><th>Marge moy</th></tr></thead><tbody>${TOP_PRODUITS.map(p => `<tr><td>${p.ref}</td><td>${p.brand}</td><td>${p.ventes}</td><td style="color:${p.retours > 0 ? "#DC2626" : "#059669"}">${p.retours}</td><td>${p.pm}€</td><td style="color:#059669">+${p.marge}€</td></tr>`).join("")}</tbody></table>
<h3>Vieux stock détaillé (côte alerte + accélération, du plus vieux au moins vieux)</h3>
<table><thead><tr><th>SKU</th><th>Référence</th><th>Marque</th><th>Grade</th><th>Jours</th><th>Prix actuel</th><th>Prix suggéré</th></tr></thead><tbody>${STOCK_EN_RAYON.filter(p => p.statut === "VIEUX" || p.statut === "BAISSE").sort((a, b) => b.jours - a.jours).map(p => `<tr><td><b>${p.sku}</b></td><td>${p.ref}</td><td>${p.brand}</td><td><b>Grade ${p.grade}</b></td><td style="color:${p.statut === "VIEUX" ? "#DC2626" : "#D97706"};font-weight:700">${p.jours}j</td><td>${p.prixVente}€</td><td style="color:#DC2626;font-weight:700">${prixSuggere(p)}€</td></tr>`).join("")}</tbody></table>
<h3>Modèles à risque</h3>
<div class="alert" style="color:#6D28D9;background:#F5F3FF;border-color:#DDD6FE">
${RETOURS_PRODUITS.filter(p => /FOLD|FLIP/i.test(p.ref)).map(p => `📱 ${p.ref} · ${p.txRet}% de retour (charnière/pli d'écran à vérifier)`).join("<br/>")}
${(() => { const a = DATA_MARQUES_VENTES.find(m => m.brand === "APPLE"), s = DATA_MARQUES_VENTES.find(m => m.brand === "SAMSUNG"); return a && s ? `<br/>🏷️ Samsung ${s.txRet}% de retour vs Apple ${a.txRet}% (${s.ventes} et ${a.ventes} ventes)` : ""; })()}
</div>
<h3>Stock complet · ${STOCK.length} articles</h3>
<table><thead><tr><th>#</th><th>SKU</th><th>Référence</th><th>Marque</th><th>Grade</th></tr></thead><tbody>${STOCK.map((p, i) => `<tr><td style="color:#888">${i + 1}</td><td><b>${p.sku}</b></td><td>${p.ref}</td><td>${p.brand}</td><td><b>Grade ${p.grade}</b></td></tr>`).join("")}</tbody></table>
</div><div class="footer">Easy Cash · EasyCo4L SAS · Orange 84100 · Zone chalandise 30km · ${date}</div>
</body></html>`;
    const w = window.open("", "_blank");
    // Corrigé 02/07 : il manquait ce garde-fou ici (présent partout ailleurs) — sans lui, un bloqueur de
    // pop-up fait planter silencieusement l'export (w est null, w.document.write plante) sans message clair.
    if (!w) {
        window.alert("Le navigateur a bloqué la fenêtre d'export. Autorise les pop-ups pour ce site puis réessaie.");
        return;
    }
    w.document.write(html);
    w.document.close();
    setTimeout(() => { w.focus(); w.print(); }, 400);
}
// ══════════════════════════════════════════════════════════════════════════════
function App() {
    const [tab, setTab] = useState("dashboard");
    const [brandF, setBrandF] = useState("TOUS");
    const [gradeF, setGradeF] = useState("TOUS");
    const [search, setSearch] = useState("");
    const [stockView, setStockView] = useState("EN_STOCK"); // Onglet Mon Stock : "EN_STOCK" | "VENDUS" | "TOUS" (ajouté 02/07)
    const [quick, setQuick] = useState(false);
    const [quickQ, setQuickQ] = useState("");
    const [toast, setToast] = useState(null);
    // Corrigé 01/07 : ces 3 états étaient déclarés à l'intérieur de l'onglet "ia" (IIFE exécutée seulement
    // si tab==="ia"), ce qui appelle useState de façon conditionnelle — interdit par les Rules of Hooks de
    // React (le nombre de hooks appelés doit être identique à chaque rendu). Ça provoquait un crash
    // ("Rendered more/fewer hooks than during the previous render") dès qu'on ouvrait l'onglet Comparateur IA.
    // Remontés ici, au niveau du composant, pour être appelés à chaque rendu quel que soit l'onglet actif.
    const [iaQuery, setIaQuery] = useState("");
    const [iaResult, setIaResult] = useState(null);
    const [iaLoading, setIaLoading] = useState(false);
    // États de l'onglet Historique (ajouté 01/07) — même raison : déclarés ici, pas dans l'IIFE de l'onglet,
    // pour respecter les Rules of Hooks.
    const [hSearch, setHSearch] = useState("");
    const [hBrandF, setHBrandF] = useState("TOUS");
    // Scanner QR de la Caisse rapide (ajouté 01/07)
    const [scanOpen, setScanOpen] = useState(false);
    useEffect(() => { if (!quick)
        setScanOpen(false); }, [quick]);
    // Éditeur d'étiquette (ajouté 02/07) — mémorise par modèle (pas par unité) les caractéristiques
    // techniques saisies à la main (photo/écran/DAS/batterie), pour ne pas les retaper à chaque impression
    // d'un même modèle. Persisté sur cet appareil, même mécanisme que les résolutions SKU et les baisses.
    const [labelEdit, setLabelEdit] = useState(null); // {p, f} ou null si fermé
    const [labelSpecs, setLabelSpecs] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("ec_label_specs") || "{}");
        }
        catch {
            return {};
        }
    });
    useEffect(() => {
        try {
            localStorage.setItem("ec_label_specs", JSON.stringify(labelSpecs));
        }
        catch { }
    }, [labelSpecs]);
    const openLabelEditor = p => {
        const remembered = labelSpecs[modelKey(p)] || {};
        // Prix réellement affiché en rayon aujourd'hui : si une baisse a été appliquée (onglet Durée en rayon),
        // c'est CE prix-là qu'il faut imprimer sur l'étiquette, pas le prix d'origine figé dans le stock (02/07).
        const baisse = baisses[p.gc];
        const prixActuel = baisse ? Number(baisse.nouveauPrix) : p.prixVente;
        const prixAvant = baisse ? Number(baisse.ancienPrix) : null;
        setLabelEdit({ p, f: {
                grade: p.grade || "A",
                prixVente: prixActuel,
                prixAvant,
                afficherPromo: !!baisse,
                mpx: remembered.mpx || "",
                ecran: remembered.ecran || "",
                dasTronc: remembered.dasTronc || "",
                dasMembre: remembered.dasMembre || "",
                batterie: remembered.batterie || "100",
                batterieNeuve: remembered.batterieNeuve || false,
                achatLocal: false,
            } });
    };
    const setLabelField = updater => setLabelEdit(le => le ? { ...le, f: typeof updater === "function" ? updater(le.f) : updater } : le);
    const imprimerLabelEdit = () => {
        if (!labelEdit)
            return;
        const { p, f } = labelEdit;
        setLabelSpecs(s => ({ ...s, [modelKey(p)]: { mpx: f.mpx, ecran: f.ecran, dasTronc: f.dasTronc, dasMembre: f.dasMembre, batterie: f.batterie, batterieNeuve: f.batterieNeuve } }));
        imprimerEtiquette(p, f);
        setLabelEdit(null);
    };
    // ── CLOCHE DE NOTIFICATIONS (ajoutée 10/07, complétée le 10/07 2e passe) — demande manager : "une cloche
    // qui regroupe toutes les notifications", puis "je veux des MAJ de ce qui se passe et bouge sur
    // l'application tous les matins, quitte à avoir une notif rien de spécial", puis "mets aussi les
    // notifications sur les nouvelles sorties de téléphone, les conférences Apple etc.".
    // Le changement de statut durée en rayon N'EST PLUS calculé ici côté navigateur (une notification qui ne
    // se déclenche qu'à l'ouverture de l'app, sur CET appareil, n'est pas "automatique tous les matins" comme
    // demandé) : c'est maintenant NOTIF_QUOTIDIEN (cf. plus haut dans le fichier) qui porte cette info, calculé
    // chaque matin par la tâche planifiée sur le serveur, avec un message neutre si rien n'a changé — jamais de
    // silence. Idem pour l'actualité téléphonie (NOTIF_ACTUALITE_TELEPHONIE) : ça vient d'une recherche web,
    // pas de nos données, donc uniquement alimentable par la tâche planifiée.
    const [notifOpen, setNotifOpen] = useState(false);
    // Refait 10/07 (retour manager : "je veux un vrai résumé, tu cliques dessus ça donne le détail" +
    // "quand je clique sur une notification et qu'il en reste... 9 ça vient 8") : chaque notification a
    // maintenant un statut lu/non lu individuel. Un clic marque CETTE notification comme lue (elle sort du
    // compte du badge, un par un) ET déplie un résumé détaillé juste en dessous, sans quitter la cloche.
    // notifLus : objet {clé de la notification: true}, réinitialisé à chaque nouveau chargement de page (donc
    // chaque matin, avec les nouvelles notifications du jour, tout redevient non lu).
    const [notifLus, setNotifLus] = useState({});
    const [notifDeplie, setNotifDeplie] = useState(null); // clé de la notification actuellement dépliée, ou null
    // Onglet vers lequel renvoie le lien "Voir dans l'onglet" à l'intérieur du résumé déplié. Pas d'entrée pour
    // "actu" (pas d'onglet dédié à l'actualité téléphonie, le lien externe déjà présent EST la source) ni pour
    // "ok" (le message "rien de spécial" n'a rien de plus à montrer).
    const NOTIF_TAB_TARGET = { rayon: "rayon", vente: "historique", lbc: "priorites", retour: "historique" };
    const NOTIF_TAB_LABEL = { rayon: "Durée en rayon", vente: "Historique", lbc: "Achats prioritaires", retour: "Historique" };
    // Liste unifiée pour la cloche : 5 sources fusionnées (rayon, Leboncoin, actualité, ventes, retours),
    // chacune taguée par catégorie, avec un champ "resume" = le vrai résumé détaillé affiché au clic (en plus
    // du "detail" court déjà visible sans cliquer). Ordre : changements de statut rayon et annonces Leboncoin
    // (actionnables) d'abord, puis actualité secteur, puis ventes et retours (informatif) — et si tout ça est
    // vide ET que la tâche planifiée a déjà tourné au moins une fois, une entrée neutre confirmant qu'il n'y a
    // rien de spécial (jamais un silence total après la 1ère exécution).
    const notifications = [
        ...NOTIF_QUOTIDIEN.changements.map(n => ({ cat: "rayon", key: `rayon-${n.gc}`, icon: n.apres === "VIEUX" ? "🔴" : n.apres === "BAISSE" ? "🟡" : "🔵",
            titre: `${n.ref}`, detail: `Passé en ${n.label} (${n.jours}j en rayon)`,
            resume: `${n.ref}${n.brand ? ` (${n.brand})` : ""} vient de passer du statut "${n.avant}" au statut "${n.apres}" (${n.label}), après ${n.jours} jours en rayon. `
                + (n.apres === "VIEUX" ? "C'est le palier le plus avancé (≥60 jours) : à considérer en priorité pour une baisse de prix ou un déstockage."
                    : n.apres === "BAISSE" ? "Seuil des 30 jours franchi : une baisse de prix commence à se justifier."
                        : "Seuil des 15 jours franchi : à surveiller, pas encore urgent.") })),
        ...LBC_DEALS.map((d, i) => ({ cat: "lbc", key: `lbc-${i}`, icon: "🔗",
            titre: `${d.brand} ${d.modele}`, detail: `${d.prix}€ · ${d.etat} · ${d.ville} · marge indicative ${d.margeIndicative > 0 ? "+" : ""}${d.margeIndicative}€`, url: d.url,
            resume: `Annonce repérée le ${d.date} : ${d.brand} ${d.modele}, ${d.prix}€, état "${d.etat}", à ${d.ville}. Marge indicative estimée à ${d.margeIndicative > 0 ? "+" : ""}${d.margeIndicative}€ par rapport à notre prix cible/moyen (${d.categorie === "gamme" ? "référence de la gamme manquante" : "un de nos modèles à forte rotation"}). Cette marge est une estimation basée sur l'état déclaré par le vendeur, jamais vérifié physiquement — à confirmer avant tout achat.` })),
        ...NOTIF_ACTUALITE_TELEPHONIE.map((a, i) => ({ cat: "actu", key: `actu-${i}`, icon: "📰",
            titre: a.titre, detail: a.resume, url: a.url,
            resume: `${a.resume} (repéré le ${a.date} par recherche web automatique)` })),
        ...NOTIF_GROSSES_VENTES.map(v => ({ cat: "vente", key: `vente-${v.gc}`, icon: "💰",
            titre: `Grosse vente : ${v.ref}`, detail: `${v.prixVente}€ vendu le ${v.venduLe.split(" ")[0]} (marge +${v.marge}€)`,
            resume: `${v.ref} vendu le ${v.venduLe} pour ${v.prixVente}€, marge de +${v.marge}€.` })),
        ...NOTIF_RETOURS_A_VERIFIER.map(r => ({ cat: "retour", key: `retour-${r.gc}`, icon: "⚪",
            titre: `Retour à vérifier : ${r.ref}`, detail: `Acheté le ${r.dateAchat}${r.nRetoursHistorique > 1 ? ` · ${r.nRetoursHistorique} retours historique sur cette référence` : ""}`,
            resume: `${r.ref}${r.brand ? ` (${r.brand})` : ""} : la dernière transaction connue sur cet article est un retour client, mais il n'est pas confirmé physiquement de retour en rayon (absent de la dernière photo de stock). À vérifier physiquement : soit il est bien de retour en rayon (à remettre en vente), soit il faut clarifier ce qu'il est devenu.` })),
    ];
    if (NOTIF_QUOTIDIEN.date && NOTIF_QUOTIDIEN.rienASignaler && LBC_DEALS.length === 0 && NOTIF_ACTUALITE_TELEPHONIE.length === 0 && NOTIF_RETOURS_A_VERIFIER.length === 0) {
        notifications.unshift({ cat: "ok", key: "rien-de-special", icon: "✅",
            titre: "Rien de spécial aujourd'hui", detail: `Vérifié automatiquement le ${NOTIF_QUOTIDIEN.date} — aucun changement de statut rayon, aucune nouvelle annonce Leboncoin, aucune actualité notable, aucun retour en attente`,
            resume: `Vérification automatique du ${NOTIF_QUOTIDIEN.date} : aucun changement de statut durée en rayon, aucune nouvelle annonce Leboncoin retenue, aucune actualité téléphonie notable, aucun retour en attente de vérification. Rien à faire aujourd'hui de ce côté.` });
    }
    const notifNonLues = notifications.filter(n => !notifLus[n.key]).length;
    // Tri par colonne (ajouté 01/07) — un état par tableau, chacun avec un tri par défaut qui reproduit
    // l'ordre déjà en place avant cet ajout (rien ne change tant qu'on ne clique pas sur un en-tête).
    const [sortStock, setSortStock] = useState({ key: null, dir: "asc" });
    const [sortHist, setSortHist] = useState({ key: "venduLe", dir: "desc" });
    const [sortRayon, setSortRayon] = useState({ key: "jours", dir: "desc" });
    const [sortScoreFull, setSortScoreFull] = useState({ key: "score", dir: "desc" });
    const [sortRetours, setSortRetours] = useState({ key: "dateRetour", dir: "desc" });
    const [sortVentes, setSortVentes] = useState({ key: "venduLe", dir: "desc" });
    const [sortGamme, setSortGamme] = useState({ key: "demandePct", dir: "desc" });
    const [sortFourn, setSortFourn] = useState({ key: "nVentes", dir: "desc" });
    const onSortStock = key => setSortStock(s => nextSort(s, key));
    const onSortHist = key => setSortHist(s => nextSort(s, key));
    const onSortRayon = key => setSortRayon(s => nextSort(s, key));
    const onSortScoreFull = key => setSortScoreFull(s => nextSort(s, key));
    const onSortRetours = key => setSortRetours(s => nextSort(s, key));
    const onSortVentes = key => setSortVentes(s => nextSort(s, key));
    const onSortGamme = key => setSortGamme(s => nextSort(s, key));
    const onSortFourn = key => setSortFourn(s => nextSort(s, key));
    // Recherche SKU (ajoutée 02/07, à la demande du manager) : présente partout où une liste de téléphones
    // existe — Mon Stock, Caisse rapide, Historique, et maintenant aussi Retours et Ventes.
    const [retSearch, setRetSearch] = useState("");
    const [ventSearch, setVentSearch] = useState("");
    const [gammeSearch, setGammeSearch] = useState("");
    const [gammeBrandF, setGammeBrandF] = useState("TOUS");
    const [fournSearch, setFournSearch] = useState("");
    const [fournSourceF, setFournSourceF] = useState("TOUS");
    const [fournView, setFournView] = useState("resume"); // sous-onglet interne : "resume" | "affaires" | "gamme" | "comparatif" | "stock"
    const [fournGammeSearch, setFournGammeSearch] = useState("");
    const [fournAffairesSearch, setFournAffairesSearch] = useState("");
    // Vue "Stock par fournisseur" (ajoutée 09/07, demande manager "voir les stocks de un seul fournisseur avec
    // les grades") : catalogue d'UN SEUL fournisseur à la fois, filtrable par grade, recherche marque/modèle,
    // paginé. CIBLÉ le 10/07 (demande manager "je veux pas tout le catalogue fournisseur, je veux que tu
    // cibles ce qui nous intéresse") : ne montre plus tout le catalogue brut du fournisseur, seulement les
    // modèles qu'EasyCash a déjà vendus au moins une fois (cf. commentaire complet sur FOURNISSEURS_STOCK_COMPLET).
    const [fournStockSource, setFournStockSource] = useState("DIPLI");
    const [fournStockGrade, setFournStockGrade] = useState("TOUS");
    // Filtre régime TVA (ajouté 09/07, demande manager "faut que tu fasses la différence entre tva classique et
    // tva sur marge, quitte à faire deux catégories distinctes") : catégorie à part entière, au même niveau que
    // le filtre grade, sur la vue Stock par fournisseur ET sur le Comparatif détaillé.
    const [fournStockTva, setFournStockTva] = useState("TOUS"); // "TOUS" | "TVA classique" | "TVA marge"
    const [fournStockSearch, setFournStockSearch] = useState("");
    const [fournStockPage, setFournStockPage] = useState(1);
    const [sortFournStock, setSortFournStock] = useState({ key: "stock", dir: "desc" });
    const onSortFournStock = key => setSortFournStock(s => nextSort(s, key));
    // Onglet "Rotation produits" (ajouté 10/07) : recherche + tri + pagination sur ROTATION_PAR_MODELE.
    const [rotSearch, setRotSearch] = useState("");
    const [rotPage, setRotPage] = useState(1);
    const [sortRot, setSortRot] = useState({ key: "delaiMoyen", dir: "asc" });
    const onSortRot = key => setSortRot(s => nextSort(s, key));
    // Pagination des grandes listes (ajoutée 02/07) — une page courante par tableau, remise à 1 dès que la
    // recherche ou un filtre change (sinon on peut se retrouver sur une page vide après avoir filtré).
    const [ventPage, setVentPage] = useState(1);
    const [retPage, setRetPage] = useState(1);
    const [hPage, setHPage] = useState(1);
    const [gammePage, setGammePage] = useState(1);
    const [fournPage, setFournPage] = useState(1);
    // Comparatif détaillé restructuré 09/07 (demande manager "faire des tableaux où on différencie TVA sur
    // marge / TVA classique") : 2 tableaux DISTINCTS et toujours visibles côte à côte au lieu d'un seul tableau
    // avec un filtre à bascule — chacun sa propre pagination.
    const [fournPageMarge, setFournPageMarge] = useState(1);
    // Catégorie "ancien stock vendu" (ajoutée 02/07) : parmi les téléphones VENDUS, ceux qui ont mis
    // longtemps à se vendre (règle TLCE 15/30/60j appliquée cette fois au délai réel achat→vente, pas à
    // une ancienneté en cours). Permet de voir, après coup, quels articles ont fini par partir mais après
    // avoir traîné en rayon — utile pour ajuster les futurs prix/baisses plus tôt.
    const [hDelaiF, setHDelaiF] = useState("TOUS");
    const quickRef = useRef(null);
    useEffect(() => { var _a; if (quick) {
        setQuickQ("");
        (_a = quickRef.current) === null || _a === void 0 ? void 0 : _a.focus();
    } }, [quick]);
    const showToast = m => { setToast(m); setTimeout(() => setToast(null), 2500); };
    // Ajouté 01/07 : les 2 cas "À vérifier" (dernier mouvement connu = un retour, mais absent de la photo de
    // stock) restaient une alerte permanente sans jamais pouvoir être refermée. On garde en mémoire (persisté
    // sur cet appareil) les vérifications faites par l'équipe pour que le statut se referme proprement une
    // fois le téléphone retrouvé physiquement — en stock ou réellement vendu.
    const [resolutions, setResolutions] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("ec_resolutions_sku") || "{}");
        }
        catch {
            return {};
        }
    });
    useEffect(() => {
        try {
            localStorage.setItem("ec_resolutions_sku", JSON.stringify(resolutions));
        }
        catch { }
    }, [resolutions]);
    const resoudreSku = (gc, situation) => {
        setResolutions(r => ({ ...r, [gc]: situation }));
        showToast(situation === "EN_STOCK" ? "Marqué en stock ✅" : "Marqué vendu 🔴");
    };
    // Ajouté 01/07 : suivi des baisses de prix déjà appliquées (persisté sur cet appareil, même mécanisme que
    // les résolutions SKU) — pour ne pas re-suggérer une baisse déjà faite et garder une trace de ce qui a
    // été traité sur le vieux stock.
    const [baisses, setBaisses] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("ec_baisses_appliquees") || "{}");
        }
        catch {
            return {};
        }
    });
    useEffect(() => {
        try {
            localStorage.setItem("ec_baisses_appliquees", JSON.stringify(baisses));
        }
        catch { }
    }, [baisses]);
    const appliquerBaisse = (gc, ancienPrix, nouveauPrix) => {
        setBaisses(b => ({ ...b, [gc]: { date: new Date().toLocaleDateString("fr-FR"), ancienPrix, nouveauPrix } }));
        showToast(`Prix baissé à ${nouveauPrix}€ ✅`);
    };
    const annulerBaisse = gc => setBaisses(b => { const c = { ...b }; delete c[gc]; return c; });
    const gradeCount = g => STOCK.filter(p => p.grade === g).length;
    const stockPct = Math.round(STOCK_VAL / TARGET * 100);
    // Trié par nombre d'articles décroissant (pas alphabétique) pour que les grosses marques (Samsung, Xiaomi…)
    // ne soient jamais coupées par un éventuel affichage limité.
    const brandCounts = STOCK.reduce((a, p) => { a[p.brand] = (a[p.brand] || 0) + 1; return a; }, {});
    const brands = ["TOUS", ...Object.keys(brandCounts).sort((a, b) => brandCounts[b] - brandCounts[a])];
    // "Vendus" dans Mon Stock (ajouté 02/07) = les 2 mécanismes réunis, à la demande du manager :
    // 1) les articles de la photo de stock vendus juste après l'export (cf. VENTES_APRES_PHOTO, patch rare) ;
    // 2) TOUS les téléphones réellement vendus de l'historique (HISTORIQUE_VENDUS, statut VENDU) — pas seulement
    //    ceux passés par la photo de stock. Grade/âge/statut TLCE ne sont pas connus pour ces derniers (ils ne sont
    //    plus en rayon physique), affichés comme "—" au lieu d'être inventés. Les retours "à vérifier" (statut
    //    RETOURNE_AVERIFIER) restent exclus d'ici : ce ne sont pas des ventes, ils vivent dans l'onglet Historique.
    const VENDUS_HISTORIQUE = HISTORIQUE_VENDUS.filter(p => p.statut === "VENDU").map(p => ({
        sku: p.sku, gc: p.gc, ref: p.ref, brand: p.brand, grade: null, dateAchat: p.dateAchat, jours: null, statut: null,
        prixVente: p.prixVente, prixAchat: p.prixAchat, margeEur: p.marge, margePct: null, score: null,
        serial: "", note: null, venduLe: p.venduLe,
    }));
    const STOCK_ET_VENDUS = [...STOCK, ...VENDUS_HISTORIQUE];
    const filtered = sortRows(STOCK_ET_VENDUS.filter(p => (brandF === "TOUS" || p.brand === brandF) && (gradeF === "TOUS" || p.grade === gradeF) && (stockView === "TOUS" || (stockView === "VENDUS" ? !!p.venduLe : !p.venduLe)) && matchesQuery(p, search)), sortStock.key, sortStock.dir);
    const nbEnStock = STOCK_ET_VENDUS.filter(p => !p.venduLe).length;
    const nbVendus = STOCK_ET_VENDUS.filter(p => !!p.venduLe).length;
    // Recherche sur le SKU GLOBAL (SKU_UNIVERS) : couvre les 124 articles en stock ET les déjà vendus/retournés
    // (historique réel des ventes), pas seulement le stock actuel — pour identifier n'importe quel téléphone
    // déjà passé par le magasin, vendu ou pas. On applique la résolution manuelle (si l'équipe l'a confirmée)
    // par-dessus la situation calculée automatiquement.
    const quickRes = quickQ.trim() ? SKU_UNIVERS.filter(p => matchesQuery(p, quickQ)).map(p => resolutions[p.gc] ? { ...p, situation: resolutions[p.gc], resolu: true } : p).sort((a, b) => (a.sku.toLowerCase() === quickQ.trim().toLowerCase() ? -1 : 0) - (b.sku.toLowerCase() === quickQ.trim().toLowerCase() ? -1 : 0)).slice(0, 6) : [];
    // Data camemberts
    const pieGrades = ["A", "B", "C", "D"].map(g => ({ name: `Grade ${g}`, value: gradeCount(g), color: GRADES[g].dot, percent: gradeCount(g) / STOCK.length }));
    const pieBrands = Object.entries(STOCK.reduce((a, p) => { a[p.brand] = (a[p.brand] || 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([b, n], i) => ({ name: b, value: n, color: BRAND_C[b] || CHART_COLORS[i], percent: n / STOCK.length }));
    const pieVentes = DATA_MARQUES_VENTES.slice(0, 6).map((m, i) => ({ name: m.brand, value: m.ventes, color: BRAND_C[m.brand] || CHART_COLORS[i], percent: m.ventes / VENTES_BRUTES }));
    // "hint" = résumé d'un coup d'œil (tooltip au survol) pour savoir ce que contient l'onglet avant de cliquer.
    // "group" sert juste à séparer visuellement le quotidien (vue d'ensemble/opérations) de l'analyse.
    const TABS = [
        { id: "dashboard", icon: "📊", label: "Dashboard", hint: "Vue d'ensemble : CA, marge, retours", group: "main" },
        { id: "ventes", icon: "💶", label: "Ventes", hint: "Détail des ventes par marque et produit", group: "main" },
        { id: "stock", icon: "📦", label: "Mon Stock", hint: "Liste et recherche du stock actuel", group: "main" },
        { id: "retours", icon: "↩️", label: "Retours", hint: "Motifs de retour et alertes qualité", group: "main" },
        { id: "rayon", icon: "⏱", label: "Durée en rayon", hint: "Ancienneté du stock (règle TLCE 15/30/60j)", group: "analyse" },
        // Fournisseurs positionné ici entre Durée en rayon et Score rentabilité (demande explicite manager 09/07
        // "mets la case fournisseur entre durée en rayon et score de rentabilité").
        { id: "fournisseurs", icon: "🏭", label: "Fournisseurs", hint: "Comparatif prix Dipli/Foxway/Recommerce par grade", group: "analyse" },
        // Ajouté 10/07, demande manager "avoir les 1300 gammes c'est bien mais crée un nouveau onglet [avec] les
        // offres les + intéressantes et ce qu'il nous faut en priorité" : onglet dédié, séparé de Fournisseurs
        // (qu'on garde intact), qui remonte directement les meilleures affaires + priorités d'achat sans avoir à
        // naviguer dans les sous-onglets de Fournisseurs.
        { id: "priorites", icon: "🎯", label: "Achats prioritaires", hint: "Meilleures offres fournisseurs et priorités d'achat, en un coup d'œil", group: "analyse" },
        { id: "score", icon: "🏅", label: "Score rentabilité", hint: "Classement des articles les + rentables", group: "analyse" },
        // Ajouté 10/07, demande manager "voir la rotation des produits, genre un iphone 15 il se vend au bout
        // de combien de temps en moyenne avec des stats et des %" : vue PAR MODÈLE (pas par article, cf. déjà
        // la colonne ROTATION dans Mon Stock), avec stats complètes (moyenne/médiane/min/max) sur l'historique.
        { id: "rotation", icon: "🔄", label: "Rotation produits", hint: "Délai de vente moyen par modèle : stats et %", group: "analyse" },
        { id: "ia", icon: "🤖", label: "Comparateur IA", hint: "Comparer un modèle aux prix du marché", group: "analyse" },
        { id: "historique", icon: "📜", label: "Historique", hint: "Les 369 téléphones déjà vendus/retournés, filtrables", group: "analyse" },
        { id: "gamme", icon: "🧩", label: "Gamme manquante", hint: "Références du réseau qu'on ne stocke pas encore", group: "analyse" },
        // Plateformes déplacé tout à droite de la nav (demande utilisateur 03/07) : c'est l'outil le
        // moins utilisé au quotidien (recherche ponctuelle multi-plateformes), donc en dernière position.
        { id: "plateformes", icon: "🔗", label: "Plateformes", hint: "Recherche multi-plateformes (LBC, eBay…)", group: "main" },
    ];
    return (React.createElement("div", { style: { fontFamily: "'Inter','Segoe UI',Arial,sans-serif", background: "#F3F4F6", minHeight: "100vh", color: "#1A1A1A" } },
        React.createElement("style", null, `
        .grid-2,.grid-3,.grid-4,.grid-5,.grid-6{display:grid;gap:12px;}
        .grid-2{grid-template-columns:repeat(2,1fr);}
        .grid-3{grid-template-columns:repeat(3,1fr);}
        .grid-4{grid-template-columns:repeat(4,1fr);}
        .grid-5{grid-template-columns:repeat(5,1fr);}
        .grid-6{grid-template-columns:repeat(6,1fr);}
        .grid-c2,.grid-c3{display:grid;gap:14px;}
        .grid-c2{grid-template-columns:1fr 1fr;}
        .grid-c3{grid-template-columns:1fr 1fr 1fr;}
        @media (max-width:900px){
          .grid-3,.grid-4,.grid-5,.grid-6,.grid-c3{grid-template-columns:repeat(2,1fr);}
        }
        @media (max-width:600px){
          .grid-2,.grid-3,.grid-4,.grid-5,.grid-6,.grid-c2,.grid-c3{grid-template-columns:1fr;}
          header{height:auto!important;flex-wrap:wrap;padding:10px 14px!important;gap:8px;}
          main{padding:14px 12px!important;}
        }
        .ec-hscroll{overflow-x:auto;}
        .ec-hscroll::-webkit-scrollbar{height:8px;}
        .ec-hscroll::-webkit-scrollbar-track{background:#F5F5F5;border-radius:8px;}
        .ec-hscroll::-webkit-scrollbar-thumb{background:#D1D5DB;border-radius:8px;}
        .ec-hscroll::-webkit-scrollbar-thumb:hover{background:${RED};}
        /* Polish ergonomie/look & feel (ajouté 02/07, à la demande du manager) : transition douce au
           changement d'onglet, lignes de tableau qui réagissent au survol pour mieux s'y retrouver visuellement,
           petite élévation sur les cartes cliquables.
           Étendu le 03/07 (demande manager : "rendre l'application beaucoup plus vivante") : retour tactile
           sur TOUS les boutons et toutes les zones cliquables de l'appli (pas seulement les quelques-unes
           stylées à la main) — via un sélecteur générique sur les boutons et sur cursor: pointer, donc ça
           s'applique automatiquement partout sans avoir à retoucher chaque bouton un par un. + petit effet de
           respiration sur les chiffres qui signalent quelque chose à traiter, + scrollbar plus fine sur les
           tableaux qui défilent, + arrivée du toast en glissade au lieu d'un pop instantané. */
        @keyframes ecFadeIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
        .ec-tabfade{animation:ecFadeIn .22s ease-out;}
        .ec-row-hover{transition:background .1s ease;}
        .ec-row-hover:hover{background:#FEF2F2!important;}
        .ec-clickable{transition:box-shadow .15s ease,transform .15s ease;}
        .ec-clickable:hover{box-shadow:0 4px 16px rgba(0,0,0,0.08);transform:translateY(-1px);}
        button{transition:transform .12s ease,filter .12s ease,box-shadow .12s ease;}
        button:hover:not(:disabled){filter:brightness(1.07);}
        button:active:not(:disabled){transform:scale(.96);}
        [style*="cursor: pointer"]{transition:transform .15s ease,box-shadow .15s ease,filter .15s ease;}
        [style*="cursor: pointer"]:hover{filter:brightness(1.025);}
        @keyframes ecPulseSoft{0%,100%{opacity:1}50%{opacity:.5}}
        .ec-pulse{animation:ecPulseSoft 1.8s ease-in-out infinite;}
        @keyframes ecToastIn{from{opacity:0;transform:translateX(28px)}to{opacity:1;transform:translateX(0)}}
        .ec-toast{animation:ecToastIn .28s cubic-bezier(.2,.8,.3,1.2);}
        /* Passe "plus pro" (03/07, demande manager) : anneau de focus cohérent avec la marque au lieu du
           contour bleu par défaut du navigateur (beaucoup d'inputs ont outline:none sans rien à la place —
           invisible au clavier, ça fait "pas fini"). Tableaux avec un fond zébré trop franc adouci. */
        input:focus,textarea:focus,select:focus{outline:none!important;box-shadow:0 0 0 3px rgba(232,0,28,0.14);border-color:${RED}!important;}
        table{border-spacing:0;}
        @keyframes ecSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
        .ec-spin{display:inline-block;animation:ecSpin .8s linear infinite;}
        /* Passe "fluidité" (03/07, demande manager : "rendre certains trucs fluides") : les modales
           (Caisse rapide, éditeur d'étiquette) apparaissaient d'un coup sec — maintenant fondu du fond +
           légère montée/zoom de la carte. Le scroll déclenché par les raccourcis du Dashboard ("Actions du
           jour") est aussi rendu fluide partout, pas juste sur les endroits où scrollIntoView était déjà
           appelé explicitement en JS. Les cartes du Comparateur IA qui changent de contenu (nouvelle
           recherche) et les onglets qui contiennent des cartes (Card) profitent aussi du fondu d'entrée
           existant (.ec-tabfade) grâce à className maintenant supporté par Card. */
        html{scroll-behavior:smooth;}
        @keyframes ecModalBgIn{from{opacity:0}to{opacity:1}}
        @keyframes ecModalCardIn{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}
        .ec-modal-bg{animation:ecModalBgIn .18s ease-out;}
        .ec-modal-card{animation:ecModalCardIn .22s cubic-bezier(.2,.8,.3,1.2);}
        /* Survol des cartes "select" (grade filter, etc.) et des liens de plateforme : transition déjà globale
           via [style*="cursor: pointer"], on ajoute juste un peu plus de douceur sur les Card elles-mêmes
           quand elles contiennent un id d'ancrage (ex: #ec-prix-verifier ciblée par un scroll fluide). */
        [id]{scroll-margin-top:16px;}
      `),
        toast && React.createElement("div", { className: "ec-toast", style: { position: "fixed", top: 16, right: 16, zIndex: 999, background: "#059669", color: "#fff", borderRadius: 12, padding: "11px 18px", fontWeight: 700, fontSize: 13, boxShadow: "0 4px 20px rgba(0,0,0,0.2)" } },
            "\u2705 ",
            toast),
        React.createElement("header", { style: { background: `linear-gradient(135deg,${RED} 0%,${RED2} 100%)`, padding: "0 22px", height: 62, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100, boxShadow: "0 3px 16px rgba(232,0,28,0.4)", flexWrap: "wrap" } },
            React.createElement(Logo, null),
            React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" } },
                React.createElement("div", { style: { position: "relative" } },
                    React.createElement("button", { onClick: () => setNotifOpen(o => !o), title: "Notifications", style: { position: "relative", background: notifOpen ? "rgba(255,255,255,0.32)" : "rgba(255,255,255,0.15)", color: WHITE, border: "1px solid rgba(255,255,255,0.35)", borderRadius: "50%", width: 38, height: 38, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, cursor: "pointer" } },
                        "\uD83D\uDD14",
                        notifNonLues > 0 && React.createElement("span", { style: { position: "absolute", top: -3, right: -3, background: "#FFFFFF", color: RED, borderRadius: 20, minWidth: 17, height: 17, fontSize: 10, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 3px", boxShadow: "0 1px 4px rgba(0,0,0,0.3)" } }, notifNonLues)),
                    notifOpen && React.createElement("div", { style: { position: "absolute", top: 46, right: 0, width: 360, maxHeight: 460, overflowY: "auto", background: WHITE, borderRadius: 14, boxShadow: "0 10px 40px rgba(0,0,0,0.25)", zIndex: 200, color: "#1A1A1A" } },
                        React.createElement("div", { style: { padding: "14px 16px", borderBottom: "1px solid #F0F0F0", fontWeight: 800, fontSize: 13, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } },
                            React.createElement("span", null,
                                "\uD83D\uDD14 Notifications",
                                notifNonLues > 0 ? ` (${notifNonLues} non lue${notifNonLues > 1 ? "s" : ""})` : ""),
                            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12 } },
                                notifNonLues > 0 && React.createElement("button", { onClick: () => setNotifLus(l => { const next = { ...l }; notifications.forEach(n => { next[n.key] = true; }); return next; }), style: { background: "none", border: "none", color: RED, fontWeight: 700, fontSize: 10.5, cursor: "pointer", padding: 0, whiteSpace: "nowrap" } }, "Tout marquer comme lu"),
                                React.createElement("button", { onClick: () => setNotifOpen(false), style: { background: "none", border: "none", color: "#aaa", fontSize: 16, cursor: "pointer", padding: 0 } }, "\u2715"))),
                        notifications.length === 0 && React.createElement("div", { style: { padding: "30px 16px", textAlign: "center", color: "#ccc", fontSize: 12 } },
                            React.createElement("div", { style: { fontSize: 26, marginBottom: 6 } }, "\uD83D\uDCED"),
                            "Aucune notification pour l'instant.",
                            NOTIF_QUOTIDIEN.date == null && React.createElement("div", { style: { marginTop: 6, fontSize: 11 } }, "1\u00E8re v\u00E9rification automatique pr\u00E9vue demain matin 8h30 (Leboncoin, statuts rayon, actualit\u00E9).")),
                        (() => {
                            const lbcNotifs = notifications.filter(n => n.cat === "lbc");
                            const toutesVues = lbcNotifs.length > 0 && lbcNotifs.every(n => notifLus[n.key]);
                            return toutesVues && React.createElement("div", { style: { padding: "9px 16px", background: "#ECFDF5", color: "#059669", fontSize: 11, fontWeight: 700, borderBottom: "1px solid #F0F0F0" } },
                                "\u2705 Toutes les annonces Leboncoin du jour ont \u00E9t\u00E9 vues (",
                                lbcNotifs.length,
                                ")");
                        })(),
                        React.createElement("div", { style: { display: "flex", flexDirection: "column" } }, notifications.map(n => {
                            const lue = !!notifLus[n.key];
                            const ouverte = notifDeplie === n.key;
                            const cible = NOTIF_TAB_TARGET[n.cat];
                            return React.createElement("div", { key: n.key, onClick: () => { setNotifLus(l => l[n.key] ? l : { ...l, [n.key]: true }); setNotifDeplie(k => k === n.key ? null : n.key); }, className: "ec-clickable", style: { padding: "11px 16px", borderBottom: "1px solid #F5F5F5", display: "flex", gap: 10, alignItems: "flex-start", cursor: "pointer", opacity: lue && !ouverte ? 0.6 : 1, background: ouverte ? "#FAFAFA" : "transparent" } },
                                React.createElement("span", { style: { fontSize: 16, flexShrink: 0 } }, n.icon),
                                React.createElement("div", { style: { minWidth: 0, flex: 1 } },
                                    React.createElement("div", { style: { fontWeight: 700, fontSize: 12, overflowWrap: "break-word" } }, n.titre),
                                    React.createElement("div", { style: { fontSize: 11, color: "#888", marginTop: 2 } }, n.detail),
                                    ouverte && React.createElement("div", { style: { marginTop: 7, paddingTop: 7, borderTop: "1px dashed #E5E7EB", fontSize: 11, color: "#555", lineHeight: 1.5 } },
                                        n.resume,
                                        n.url && React.createElement("div", null,
                                            React.createElement("a", { href: n.url, target: "_blank", rel: "noreferrer", onClick: e => e.stopPropagation(), style: { fontSize: 11, color: RED, fontWeight: 700, display: "inline-block", marginTop: 6 } }, "Voir l'annonce \u2192")),
                                        cible && React.createElement("div", null,
                                            React.createElement("button", { onClick: e => { e.stopPropagation(); setTab(cible); setNotifOpen(false); }, style: { background: "none", border: "none", color: RED, fontWeight: 700, fontSize: 11, cursor: "pointer", padding: 0, marginTop: 6 } },
                                                "Voir dans ",
                                                NOTIF_TAB_LABEL[cible],
                                                " \u2192"))),
                                    !ouverte && React.createElement("div", { style: { fontSize: 10.5, color: "#bbb", fontWeight: 700, marginTop: 4 } },
                                        lue ? "Relire le résumé" : "Voir le résumé",
                                        " \u2192")));
                        })),
                        React.createElement("div", { style: { padding: "9px 16px", fontSize: 10, color: "#ccc", borderTop: "1px solid #F0F0F0" } },
                            "Ventes \u2265 ",
                            SEUIL_GROSSE_VENTE,
                            "\u20AC \u00B7 V\u00E9rification auto ",
                            NOTIF_QUOTIDIEN.date ? `: ${NOTIF_QUOTIDIEN.date}` : "pas encore passée",
                            " \u00B7 Leboncoin ",
                            LBC_DERNIERE_MAJ ? `maj ${LBC_DERNIERE_MAJ}` : "pas encore mis à jour"))),
                React.createElement("button", { onClick: () => setQuick(true), style: { background: "rgba(255,255,255,0.22)", color: WHITE, border: "1px solid rgba(255,255,255,0.4)", borderRadius: 24, padding: "7px 16px", fontWeight: 700, fontSize: 13, cursor: "pointer" } }, "\u26A1 Caisse rapide"),
                React.createElement("button", { onClick: exportPDF, style: { background: "rgba(255,255,255,0.15)", color: WHITE, border: "1px solid rgba(255,255,255,0.3)", borderRadius: 8, padding: "7px 12px", fontWeight: 600, fontSize: 12, cursor: "pointer" } }, "\uD83D\uDCC4 PDF"),
                React.createElement("button", { onClick: openGmailRapport, style: { background: "rgba(255,255,255,0.15)", color: WHITE, border: "1px solid rgba(255,255,255,0.3)", borderRadius: 8, padding: "7px 12px", fontWeight: 600, fontSize: 12, cursor: "pointer" } }, "\uD83D\uDCE7 Gmail"),
                React.createElement("button", { onClick: () => { exportCSV(); showToast("Export Excel téléchargé !"); }, style: { background: WHITE, color: RED, border: "none", borderRadius: 8, padding: "7px 12px", fontWeight: 800, fontSize: 12, cursor: "pointer" } }, "\uD83D\uDCCA Excel"))),
        React.createElement("div", { style: { background: WHITE, borderBottom: "1px solid #E5E7EB", padding: "9px 22px", display: "flex", alignItems: "center", gap: 14 } },
            React.createElement("span", { style: { fontSize: 12, fontWeight: 800, whiteSpace: "nowrap" } }, "\uD83C\uDFAF Objectif stock 35 000\u20AC"),
            React.createElement("div", { style: { flex: 1, height: 10, background: "#F0F0F0", borderRadius: 6, overflow: "hidden" } },
                React.createElement("div", { style: { height: "100%", width: `${Math.min(stockPct, 100)}%`, borderRadius: 6, background: stockPct >= 100 ? "#059669" : stockPct >= 75 ? "#F59E0B" : RED, transition: "width .6s" } })),
            React.createElement("span", { style: { fontSize: 12, fontWeight: 700, whiteSpace: "nowrap" } },
                React.createElement("b", { style: { color: RED } },
                    STOCK_VAL.toLocaleString("fr-FR"),
                    "\u20AC"),
                React.createElement("span", { style: { color: "#888" } }, " / 35 000\u20AC \u00B7 manque "),
                React.createElement("b", { style: { color: RED } },
                    (TARGET - STOCK_VAL).toLocaleString("fr-FR"),
                    "\u20AC"))),
        React.createElement("div", { style: { background: "#FAFAFA", borderBottom: "1px solid #E5E7EB", padding: "8px 22px", display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" } },
            React.createElement("span", { style: { fontSize: 11, color: "#888", fontWeight: 700 } }, "STOCK PAR GRADE :"),
            ["A", "B", "C", "D"].map(g => {
                const n = gradeCount(g), gd = GRADES[g], active = gradeF === g;
                return React.createElement("button", { key: g, onClick: () => { setGradeF(active ? "TOUS" : g); setTab("stock"); }, style: { background: active ? gd.dot : gd.bg, color: active ? WHITE : gd.color, border: `1.5px solid ${gd.dot}`, borderRadius: 20, padding: "5px 14px", fontSize: 12, fontWeight: 800, cursor: "pointer", transition: "all .15s", display: "flex", alignItems: "center", gap: 5 } },
                    React.createElement("span", { style: { width: 7, height: 7, borderRadius: "50%", background: active ? WHITE : gd.dot } }),
                    " Grade ",
                    g,
                    " \u00B7 ",
                    n);
            }),
            React.createElement("span", { style: { fontSize: 11, color: "#888", marginLeft: "auto", fontWeight: 600 } },
                "Total : ",
                STOCK.length,
                " articles")),
        React.createElement("nav", { style: { background: WHITE, borderBottom: "1px solid #E5E7EB", padding: "6px 22px", display: "flex", gap: 4, overflowX: "auto", alignItems: "center", position: "sticky", top: 62, zIndex: 90, boxShadow: "0 2px 8px rgba(0,0,0,0.04)" } }, TABS.map((t, i) => React.createElement("span", { key: t.id, style: { display: "flex", alignItems: "center" } },
            i > 0 && t.group !== TABS[i - 1].group && React.createElement("span", { style: { width: 1, alignSelf: "stretch", background: "#E5E7EB", margin: "4px 6px", display: "inline-block" } }),
            React.createElement("button", { onClick: () => setTab(t.id), title: t.hint, style: { background: tab === t.id ? "#FEE2E2" : "none", border: "none", cursor: "pointer", padding: "9px 16px", fontSize: 13, fontWeight: tab === t.id ? 800 : 500, color: tab === t.id ? RED : "#666", borderRadius: 20, display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap", transition: "background .12s" } },
                React.createElement("span", null, t.icon),
                t.label)))),
        labelEdit && React.createElement(LabelEditorModal, { p: labelEdit.p, f: labelEdit.f, setF: setLabelField, onPrint: imprimerLabelEdit, onClose: () => setLabelEdit(null) }),
        quick && React.createElement("div", { className: "ec-modal-bg", style: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 200, display: "flex", alignItems: "flex-start", justifyContent: "center", paddingTop: 68, backdropFilter: "blur(4px)" }, onClick: e => { if (e.target === e.currentTarget)
                setQuick(false); } },
            React.createElement("div", { className: "ec-modal-card", style: { background: WHITE, borderRadius: 20, width: "100%", maxWidth: 580, boxShadow: "0 24px 80px rgba(0,0,0,0.3)", overflow: "hidden" } },
                React.createElement("div", { style: { background: `linear-gradient(135deg,${RED},${RED2})`, padding: "16px 20px", display: "flex", alignItems: "center", gap: 12 } },
                    React.createElement("span", { style: { fontSize: 18 } }, "\u26A1"),
                    React.createElement("input", { ref: quickRef, value: quickQ, onChange: e => setQuickQ(e.target.value), placeholder: "SKU/gencode, mod\u00E8le, couleur, grade, n\u00B0 de s\u00E9rie\u2026", style: { flex: 1, background: "rgba(255,255,255,0.22)", border: "none", borderRadius: 12, padding: "10px 14px", fontSize: 16, fontWeight: 700, color: WHITE, outline: "none", textTransform: "uppercase" } }),
                    React.createElement("button", { onClick: () => setScanOpen(o => !o), title: "Scanner l'\u00E9tiquette QR avec la cam\u00E9ra", style: { background: scanOpen ? WHITE : "rgba(255,255,255,0.2)", color: scanOpen ? RED : WHITE, border: "none", borderRadius: 8, fontSize: 16, cursor: "pointer", padding: "6px 10px" } }, "\uD83D\uDCF7"),
                    React.createElement("button", { onClick: () => setQuick(false), style: { background: "rgba(255,255,255,0.2)", border: "none", borderRadius: 8, color: WHITE, fontSize: 16, cursor: "pointer", padding: "6px 10px" } }, "\u2715")),
                scanOpen && React.createElement(QrScannerBox, { onDetect: code => { setQuickQ(code); setScanOpen(false); }, onClose: () => setScanOpen(false) }),
                React.createElement("div", { style: { maxHeight: 420, overflowY: "auto" } },
                    !quickQ && React.createElement("div", { style: { padding: "30px 20px", textAlign: "center", color: "#ccc" } },
                        React.createElement("div", { style: { fontSize: 36, marginBottom: 8 } }, "\uD83D\uDD0D"),
                        React.createElement("div", null,
                            "Tape le ",
                            React.createElement("b", null, "SKU"),
                            " (= le gencode), le mod\u00E8le, la ",
                            React.createElement("b", null, "couleur"),
                            ", le ",
                            React.createElement("b", null, "grade"),
                            " (A/B/C/D) ou le ",
                            React.createElement("b", null, "n\u00B0 de s\u00E9rie"),
                            " \u00B7 recherche globale dans les ",
                            React.createElement("b", null, SKU_UNIVERS.length),
                            " t\u00E9l\u00E9phones connus (en stock ET d\u00E9j\u00E0 vendus)")),
                    quickQ && quickRes.length === 0 && React.createElement("div", { style: { padding: "30px 20px", textAlign: "center", color: "#aaa" } },
                        React.createElement("div", { style: { fontSize: 30, marginBottom: 8 } }, "\uD83E\uDD37"),
                        React.createElement("div", null,
                            "Aucun r\u00E9sultat pour ",
                            React.createElement("b", { style: { color: "#333" } }, quickQ)),
                        React.createElement("div", { style: { marginTop: 12 } },
                            React.createElement(PlatformLinks, { query: quickQ }))),
                    quickRes.map((p, i) => {
                        var _a;
                        return React.createElement("div", { key: i, style: { padding: "13px 20px", borderBottom: "1px solid #F0F0F0", background: p.situation === "VENDU" ? "#FEF2F2" : p.situation === "A_VERIFIER" ? "#F9FAFB" : "transparent" } },
                            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 6, flexWrap: "wrap" } },
                                React.createElement(SkuBadge, { sku: p.sku, size: 12 }),
                                React.createElement("div", { style: { fontWeight: 800, fontSize: 13, letterSpacing: "0.2px" } }, p.ref),
                                p.resolu && React.createElement("span", { style: { fontSize: 10, color: "#059669", fontWeight: 700 } },
                                    "\u2713 v\u00E9rifi\u00E9 par l'\u00E9quipe ",
                                    React.createElement("button", { onClick: () => setResolutions(r => { const c = { ...r }; delete c[p.gc]; return c; }), style: { background: "none", border: "none", color: "#888", textDecoration: "underline", cursor: "pointer", fontSize: 10, marginLeft: 4 } }, "annuler"))),
                            p.prixVente != null &&
                                React.createElement("div", { style: { fontSize: 15, fontWeight: 900, color: p.situation === "EN_STOCK" ? "#059669" : "#888", marginBottom: 8 } },
                                    p.situation === "EN_STOCK" ? "Prix de vente actuel : " : "Vendu à : ",
                                    p.prixVente,
                                    "\u20AC"),
                            p.situation === "VENDU" &&
                                React.createElement("div", { style: { background: "#DC2626", color: WHITE, borderRadius: 8, padding: "7px 10px", fontSize: 12, fontWeight: 800, marginBottom: 8 } },
                                    "\uD83D\uDD34 D\u00C9J\u00C0 VENDU",
                                    p.venduLe ? ` le ${p.venduLe}` : "",
                                    " \u00B7 cette unit\u00E9 n'est plus en stock, ne pas revendre"),
                            p.situation === "A_VERIFIER" && React.createElement(React.Fragment, null,
                                React.createElement("div", { style: { background: "#6B7280", color: WHITE, borderRadius: 8, padding: "7px 10px", fontSize: 12, fontWeight: 800, marginBottom: 8 } }, "\u26AA RETOUR NON CONFIRM\u00C9 EN RAYON \u00B7 derni\u00E8re trace = un retour client, absent de la photo de stock du 06/07. \u00C0 v\u00E9rifier physiquement."),
                                React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: 8 } },
                                    React.createElement("button", { onClick: () => resoudreSku(p.gc, "EN_STOCK"), style: { flex: 1, background: "#ECFDF5", color: "#059669", border: "1px solid #BBF7D0", borderRadius: 8, padding: "6px 8px", fontSize: 11, fontWeight: 800, cursor: "pointer" } }, "\u2705 Retrouv\u00E9 en stock"),
                                    React.createElement("button", { onClick: () => resoudreSku(p.gc, "VENDU"), style: { flex: 1, background: "#FEF2F2", color: RED, border: "1px solid #FECACA", borderRadius: 8, padding: "6px 8px", fontSize: 11, fontWeight: 800, cursor: "pointer" } }, "\uD83D\uDD34 En fait vendu"))),
                            p.situation === "EN_STOCK" &&
                                React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 6 } },
                                    "Achet\u00E9 le ",
                                    React.createElement("b", null, p.dateAchat)),
                            React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginBottom: 8 } },
                                React.createElement(BrandBadge, { brand: p.brand }),
                                p.grade && React.createElement(GradePill, { grade: p.grade }),
                                p.grade && React.createElement("span", { style: { fontSize: 11, color: "#888" } }, (_a = GRADES[p.grade]) === null || _a === void 0 ? void 0 : _a.label),
                                p.situation === "EN_STOCK" && React.createElement(AgeBadge, { jours: p.jours, statut: p.ageStatut }),
                                p.situation !== "EN_STOCK" && React.createElement("span", { style: { fontSize: 11, color: "#888" } },
                                    "Achet\u00E9 le ",
                                    p.dateAchat)),
                            p.note && React.createElement("div", { style: { background: p.situation === "EN_STOCK" ? "#FFFBEB" : "#F3F4F6", border: `1px solid ${p.situation === "EN_STOCK" ? "#FDE68A" : "#E5E7EB"}`, color: p.situation === "EN_STOCK" ? "#A16207" : "#6B7280", borderRadius: 8, padding: "5px 9px", fontSize: 11, fontWeight: 600, marginBottom: 8 } },
                                "\u26A0\uFE0F ",
                                p.note),
                            React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" } },
                                React.createElement(PlatformLinks, { query: p.ref, mini: true }),
                                p.situation === "EN_STOCK" && React.createElement(PrintLabelBtn, { p: p, mini: true, onClick: openLabelEditor })));
                    })))),
        React.createElement("main", { style: { padding: "20px 22px", maxWidth: 1280, margin: "0 auto" } },
            React.createElement("div", { key: tab, className: "ec-tabfade" },
                tab === "dashboard" && React.createElement("div", null,
                    React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 } },
                        React.createElement("button", { className: "ec-clickable", onClick: () => { var _a; return (_a = document.getElementById("ec-prix-verifier")) === null || _a === void 0 ? void 0 : _a.scrollIntoView({ behavior: "smooth", block: "start" }); }, style: { flex: "1 1 220px", display: "flex", alignItems: "center", gap: 10, background: "#FFFBEB", border: "1.5px solid #FDE68A", borderRadius: 14, padding: "12px 16px", cursor: "pointer", textAlign: "left", font: "inherit" } },
                            React.createElement("span", { style: { fontSize: 22 } }, "\u26A0\uFE0F"),
                            React.createElement("div", null,
                                React.createElement("div", { className: PRIX_INCOHERENTS.length > 0 ? "ec-pulse" : "", style: { fontWeight: 900, fontSize: 18, color: "#D97706", lineHeight: 1 } }, PRIX_INCOHERENTS.length),
                                React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "#A16207", marginTop: 2 } }, "Prix \u00E0 v\u00E9rifier"))),
                        React.createElement("button", { className: "ec-clickable", onClick: () => setTab("rayon"), style: { flex: "1 1 220px", display: "flex", alignItems: "center", gap: 10, background: "#FEF2F2", border: "1.5px solid #FECACA", borderRadius: 14, padding: "12px 16px", cursor: "pointer", textAlign: "left", font: "inherit" } },
                            React.createElement("span", { style: { fontSize: 22 } }, "\uD83D\uDD34"),
                            React.createElement("div", null,
                                React.createElement("div", { className: AGE_VIEUX > 0 ? "ec-pulse" : "", style: { fontWeight: 900, fontSize: 18, color: RED, lineHeight: 1 } }, AGE_VIEUX),
                                React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "#991B1B", marginTop: 2 } }, "Vieux stock \u00E0 liquider (\u226560j)"))),
                        React.createElement("button", { className: "ec-clickable", onClick: () => setTab("gamme"), style: { flex: "1 1 220px", display: "flex", alignItems: "center", gap: 10, background: "#F5F3FF", border: "1.5px solid #DDD6FE", borderRadius: 14, padding: "12px 16px", cursor: "pointer", textAlign: "left", font: "inherit" } },
                            React.createElement("span", { style: { fontSize: 22 } }, "\uD83E\uDDE9"),
                            React.createElement("div", null,
                                React.createElement("div", { style: { fontWeight: 900, fontSize: 18, color: "#7C3AED", lineHeight: 1 } }, "15"),
                                React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "#5B21B6", marginTop: 2 } }, "R\u00E9assort prioritaire (Gamme)")))),
                    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 14, background: "linear-gradient(135deg,#FFF7ED,#FFFBEB)", border: "1.5px solid #FDE68A", borderRadius: 16, padding: "14px 18px", marginBottom: 18, flexWrap: "wrap" } },
                        React.createElement("span", { style: { fontSize: 30 } }, "\uD83C\uDFC6"),
                        React.createElement("div", { style: { flex: 1, minWidth: 160 } },
                            React.createElement("div", { style: { fontSize: 11, fontWeight: 800, color: "#B45309", textTransform: "uppercase", letterSpacing: "0.4px" } }, "Best-seller du mois"),
                            React.createElement("div", { style: { fontWeight: 800, fontSize: 14, marginTop: 2 } }, TOP_PRODUITS[0].ref)),
                        React.createElement("div", { style: { textAlign: "right" } },
                            React.createElement("div", { style: { fontWeight: 900, fontSize: 20, color: "#059669", lineHeight: 1 } }, TOP_PRODUITS[0].ventes),
                            React.createElement("div", { style: { fontSize: 10, color: "#888", marginTop: 2 } }, "ventes")),
                        React.createElement("div", { style: { textAlign: "right" } },
                            React.createElement("div", { style: { fontWeight: 900, fontSize: 20, color: "#2563EB", lineHeight: 1 } },
                                "+",
                                TOP_PRODUITS[0].marge,
                                "\u20AC"),
                            React.createElement("div", { style: { fontSize: 10, color: "#888", marginTop: 2 } }, "marge moy."))),
                    React.createElement("div", { className: "grid-4", style: { marginBottom: 18 } },
                        React.createElement(KPI, { icon: "\uD83D\uDCE6", label: "Valeur stock", value: `${STOCK_VAL.toLocaleString("fr-FR")}€`, sub: `${STOCK.length} unités · objectif 35K€`, color: RED }),
                        React.createElement(KPI, { icon: "\uD83D\uDCB6", label: "CA net p\u00E9riode", value: `${CA_NET.toLocaleString("fr-FR")}€`, sub: `${VENTES_BRUTES} tél. + ${ACCESSOIRES_VENTES_NB} access. · CA brut ${CA_BRUT.toLocaleString("fr-FR")}€`, color: "#2563EB" }),
                        React.createElement(KPI, { icon: "\uD83D\uDCC8", label: "Marge nette", value: `${MARGE_NETTE.toLocaleString("fr-FR")}€`, sub: `${Math.round(MARGE_NETTE / CA_NET * 100)}% du CA net · brut ${MARGE_BRUTE.toLocaleString("fr-FR")}€`, color: "#059669" }),
                        React.createElement(KPI, { icon: "\u21A9\uFE0F", label: "Impact retours", value: `-${CA_RETOURS.toLocaleString("fr-FR")}€`, sub: `${RETOURS_NB} retours (téléphones) · marge perdue ${MARGE_RETOURS.toLocaleString("fr-FR")}€`, color: "#D97706" })),
                    React.createElement("div", { className: "grid-c3", style: { marginBottom: 14 } },
                        React.createElement(Card, null,
                            React.createElement(SectionTitle, null, "\u2B50 Stock par grade"),
                            React.createElement(ResponsiveContainer, { width: "100%", height: 180 },
                                React.createElement(PieChart, null,
                                    React.createElement(Pie, { data: pieGrades, cx: "50%", cy: "50%", innerRadius: 45, outerRadius: 75, paddingAngle: 3, dataKey: "value" }, pieGrades.map((e, i) => React.createElement(Cell, { key: i, fill: e.color }))),
                                    React.createElement(Tooltip, { content: React.createElement(PieTooltip, null) }))),
                            React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" } }, pieGrades.map(e => React.createElement("span", { key: e.name, style: { display: "flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 700 } },
                                React.createElement("span", { style: { width: 8, height: 8, borderRadius: "50%", background: e.color } }),
                                e.name,
                                " : ",
                                e.value)))),
                        React.createElement(Card, null,
                            React.createElement(SectionTitle, null, "\uD83C\uDFEA Stock par marque"),
                            React.createElement(ResponsiveContainer, { width: "100%", height: 180 },
                                React.createElement(PieChart, null,
                                    React.createElement(Pie, { data: pieBrands, cx: "50%", cy: "50%", innerRadius: 45, outerRadius: 75, paddingAngle: 3, dataKey: "value" }, pieBrands.map((e, i) => React.createElement(Cell, { key: i, fill: e.color }))),
                                    React.createElement(Tooltip, { content: React.createElement(PieTooltip, null) }))),
                            React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" } }, pieBrands.map(e => React.createElement("span", { key: e.name, style: { display: "flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 700 } },
                                React.createElement("span", { style: { width: 8, height: 8, borderRadius: "50%", background: e.color } }),
                                e.name,
                                ":",
                                e.value)))),
                        React.createElement(Card, null,
                            React.createElement(SectionTitle, { color: "#2563EB" }, "\uD83D\uDCB6 Ventes par marque"),
                            React.createElement(ResponsiveContainer, { width: "100%", height: 180 },
                                React.createElement(PieChart, null,
                                    React.createElement(Pie, { data: pieVentes, cx: "50%", cy: "50%", innerRadius: 45, outerRadius: 75, paddingAngle: 3, dataKey: "value" }, pieVentes.map((e, i) => React.createElement(Cell, { key: i, fill: e.color }))),
                                    React.createElement(Tooltip, { content: React.createElement(PieTooltip, null) }))),
                            React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" } }, pieVentes.map(e => React.createElement("span", { key: e.name, style: { display: "flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 700 } },
                                React.createElement("span", { style: { width: 8, height: 8, borderRadius: "50%", background: e.color } }),
                                e.name,
                                ":",
                                e.value))))),
                    React.createElement(Card, { style: { marginBottom: 14 } },
                        React.createElement(SectionTitle, null, "\uD83D\uDCC5 Ventes mensuelles vs Retours (10/12/2025 \u2192 07/07/2026)"),
                        React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 12 } }, "\u26A0\uFE0F Les retours sont compt\u00E9s s\u00E9par\u00E9ment \u00B7 ils ne font PAS partie des ventes"),
                        React.createElement(ResponsiveContainer, { width: "100%", height: 220 },
                            React.createElement(BarChart, { data: DATA_MOIS, barGap: 4 },
                                React.createElement(CartesianGrid, { strokeDasharray: "3 3", stroke: "#F0F0F0" }),
                                React.createElement(XAxis, { dataKey: "mois", tick: { fontSize: 12 } }),
                                React.createElement(YAxis, { tick: { fontSize: 11 } }),
                                React.createElement(Tooltip, { formatter: (v, n) => [v, n === "ventes" ? "Ventes" : n === "retours" ? "Retours" : "CA"] }),
                                React.createElement(Legend, { formatter: v => v === "ventes" ? "Ventes (transactions réelles)" : v === "retours" ? "Retours (annulations)" : "CA ventes" }),
                                React.createElement(Bar, { dataKey: "ventes", fill: RED, radius: [4, 4, 0, 0], name: "ventes" }),
                                React.createElement(Bar, { dataKey: "retours", fill: "#FCA5A5", radius: [4, 4, 0, 0], name: "retours" })))),
                    React.createElement(Card, null,
                        React.createElement(SectionTitle, { color: "#2563EB" }, "\uD83D\uDCC8 \u00C9volution du CA total"),
                        React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 12 } }, "Chaque point = total du mois affich\u00E9 uniquement (pas un cumul depuis janvier) \u00B7 t\u00E9l\u00E9phones + accessoires, d\u00E9j\u00E0 net des retours de ce mois-l\u00E0."),
                        React.createElement(ResponsiveContainer, { width: "100%", height: 200 },
                            React.createElement(LineChart, { data: DATA_MOIS_NET },
                                React.createElement(CartesianGrid, { strokeDasharray: "3 3", stroke: "#F0F0F0" }),
                                React.createElement(XAxis, { dataKey: "mois", tick: { fontSize: 12 } }),
                                React.createElement(YAxis, { tick: { fontSize: 11 }, tickFormatter: v => `${(v / 1000).toFixed(0)}K` }),
                                React.createElement(Tooltip, { formatter: v => `${v.toLocaleString("fr-FR")}€` }),
                                React.createElement(Legend, null),
                                React.createElement(Line, { type: "monotone", dataKey: "caFinal", stroke: "#2563EB", strokeWidth: 2.5, dot: { r: 4 }, name: "CA total" }),
                                React.createElement(Line, { type: "monotone", dataKey: "margeFinale", stroke: "#059669", strokeWidth: 2, dot: { r: 3 }, name: "Marge totale" })))),
                    React.createElement(Card, { style: { marginTop: 14 } },
                        React.createElement(SectionTitle, { color: "#111827" }, "\uD83C\uDFAF Suivi mensuel des objectifs \u00B7 CA & Marge Brute"),
                        React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 12 } },
                            "CA ventes (bleu) vs objectif ",
                            CA_TARGET_MENSUEL.toLocaleString("fr-FR"),
                            "\u20AC/mois \u00B7 Marge Brute (rouge) vs objectif (violet, connu \u00E0 partir d'avril)."),
                        React.createElement(ResponsiveContainer, { width: "100%", height: 220 },
                            React.createElement(ComposedChart, { data: DATA_MOIS_NET },
                                React.createElement(CartesianGrid, { strokeDasharray: "3 3", stroke: "#F0F0F0" }),
                                React.createElement(XAxis, { dataKey: "mois", tick: { fontSize: 12 } }),
                                React.createElement(YAxis, { tick: { fontSize: 11 }, tickFormatter: v => `${(v / 1000).toFixed(0)}K` }),
                                React.createElement(Tooltip, { formatter: (v, n) => [v == null ? "" : `${v.toLocaleString("fr-FR")}€`, n] }),
                                React.createElement(Legend, { wrapperStyle: { fontSize: 12 } }),
                                React.createElement(ReferenceLine, { y: CA_TARGET_MENSUEL, stroke: "#2563EB", strokeDasharray: "5 4", label: { value: "Obj. CA", position: "insideTopRight", fill: "#2563EB", fontSize: 10, fontWeight: 800 } }),
                                React.createElement(Bar, { dataKey: "caFinal", fill: "#2563EB", radius: [4, 4, 0, 0], name: "CA ventes", barSize: 14 }),
                                React.createElement(Bar, { dataKey: "margeFinale", fill: RED, radius: [4, 4, 0, 0], name: "Marge brute", barSize: 14 }),
                                React.createElement(Bar, { dataKey: "margeObjectif", fill: "#7C3AED", radius: [4, 4, 0, 0], name: "Objectif Marge", barSize: 14 }))),
                        (() => {
                            const lastCA = DATA_MOIS_NET[DATA_MOIS_NET.length - 1];
                            const hitCA = lastCA.caFinal >= CA_TARGET_MENSUEL;
                            const lastMg = DATA_MOIS_NET.filter(m => m.margeObjectif != null).slice(-1)[0];
                            return React.createElement("div", { style: { marginTop: 10, fontSize: 12, color: "#555", display: "flex", flexDirection: "column", gap: 4 } },
                                React.createElement("div", null,
                                    React.createElement("b", null,
                                        "CA ",
                                        lastCA.mois),
                                    " : ",
                                    React.createElement("b", { style: { color: hitCA ? "#059669" : RED } },
                                        lastCA.caFinal.toLocaleString("fr-FR"),
                                        "\u20AC"),
                                    " / ",
                                    CA_TARGET_MENSUEL.toLocaleString("fr-FR"),
                                    "\u20AC (",
                                    Math.round(lastCA.caFinal / CA_TARGET_MENSUEL * 100),
                                    "%)"),
                                lastMg && (() => {
                                    const hitMg = lastMg.margeFinale >= lastMg.margeObjectif;
                                    return React.createElement("div", null,
                                        React.createElement("b", null,
                                            "Marge ",
                                            lastMg.mois),
                                        " : ",
                                        React.createElement("b", { style: { color: hitMg ? "#059669" : RED } },
                                            lastMg.margeFinale.toLocaleString("fr-FR"),
                                            "\u20AC"),
                                        " / ",
                                        lastMg.margeObjectif.toLocaleString("fr-FR"),
                                        "\u20AC (",
                                        Math.round(lastMg.margeFinale / lastMg.margeObjectif * 100),
                                        "%)",
                                        lastMg.mois === "Juil" && React.createElement("span", { style: { color: "#888" } }, " \u00B7 \u26A0\uFE0F 7 jours de recul (01\u219207/07), pas encore comparable sur le mois complet"));
                                })());
                        })()),
                    React.createElement(Card, { style: { marginTop: 14 } },
                        React.createElement(SectionTitle, { color: "#0891B2" }, "\uD83D\uDD0C Accessoires \u00B7 Hydrogel & Fairplay"),
                        React.createElement("div", { className: "grid-4", style: { marginBottom: 14 } },
                            React.createElement("div", { style: { background: "#F9FAFB", borderRadius: 12, padding: "12px 14px", textAlign: "center" } },
                                React.createElement("div", { style: { fontWeight: 900, fontSize: 24, color: "#0891B2", lineHeight: 1 } }, ACCESSOIRES_VENTES_NB),
                                React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "#666", marginTop: 4 } }, "Accessoires vendus (Jan-Juil)")),
                            React.createElement("div", { style: { background: "#F9FAFB", borderRadius: 12, padding: "12px 14px", textAlign: "center" } },
                                React.createElement("div", { style: { fontWeight: 900, fontSize: 24, color: "#0891B2", lineHeight: 1 } }, (ACCESSOIRES_VENTES_NB / VENTES_BRUTES).toFixed(2)),
                                React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "#666", marginTop: 4 } }, "Accessoire vendu / t\u00E9l\u00E9phone vendu (moy.)")),
                            React.createElement("div", { style: { background: "#F9FAFB", borderRadius: 12, padding: "12px 14px", textAlign: "center" } },
                                React.createElement("div", { style: { fontWeight: 900, fontSize: 24, color: "#0891B2", lineHeight: 1 } },
                                    (ACCESSOIRES_CA_NET / CA_NET * 100).toFixed(1),
                                    "%"),
                                React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "#666", marginTop: 4 } },
                                    "Part du CA net total (",
                                    ACCESSOIRES_CA_NET.toLocaleString("fr-FR"),
                                    "\u20AC / ",
                                    CA_NET.toLocaleString("fr-FR"),
                                    "\u20AC)")),
                            React.createElement("div", { style: { background: "#F9FAFB", borderRadius: 12, padding: "12px 14px", textAlign: "center" } },
                                React.createElement("div", { style: { fontWeight: 900, fontSize: 24, color: "#0891B2", lineHeight: 1 } },
                                    (ACCESSOIRES_CA_NET / ACCESSOIRES_VENTES_NB).toFixed(2),
                                    "\u20AC"),
                                React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "#666", marginTop: 4 } }, "Prix moyen / accessoire"))),
                        React.createElement("div", { style: { fontSize: 12, color: "#555" } },
                            "R\u00E9partition (sur ",
                            ACCESSOIRES_VENTES_NB,
                            " accessoires) : ",
                            React.createElement("b", { style: { color: "#0891B2" } }, "Hydrogel"),
                            " ",
                            ACCESSOIRES_DETAIL.HYDROGEL.qte,
                            " (",
                            Math.round(ACCESSOIRES_DETAIL.HYDROGEL.qte / ACCESSOIRES_VENTES_NB * 100),
                            "%) \u00B7 ",
                            React.createElement("b", { style: { color: "#7C3AED" } }, "Fairplay"),
                            " ",
                            ACCESSOIRES_DETAIL.FAIRPLAY.qte,
                            " (",
                            Math.round(ACCESSOIRES_DETAIL.FAIRPLAY.qte / ACCESSOIRES_VENTES_NB * 100),
                            "%) \u00B7 ",
                            React.createElement("b", { style: { color: "#888" } }, "Divers"),
                            " ",
                            ACCESSOIRES_DETAIL.AUTRE.qte,
                            " (",
                            Math.round(ACCESSOIRES_DETAIL.AUTRE.qte / ACCESSOIRES_VENTES_NB * 100),
                            "%)")),
                    PRIX_INCOHERENTS.length > 0 && React.createElement(Card, { id: "ec-prix-verifier", style: { marginTop: 14, borderLeft: "5px solid #D97706" } },
                        React.createElement(SectionTitle, { color: "#D97706" },
                            "\u26A0\uFE0F Prix \u00E0 v\u00E9rifier \u00B7 \u00E9cart important vs march\u00E9 (",
                            PRIX_INCOHERENTS.length,
                            " article",
                            PRIX_INCOHERENTS.length > 1 ? "s" : "",
                            ")"),
                        React.createElement("div", { style: { fontSize: 12, color: "#888", marginBottom: 12 } }, "Comparaison automatique entre le prix affich\u00E9 en stock et l'estimation march\u00E9 (grade ajust\u00E9) \u00B7 un prix \u00E0 0\u20AC ou tr\u00E8s \u00E9loign\u00E9 du march\u00E9 m\u00E9rite d'\u00EAtre rev\u00E9rifi\u00E9 avant la mise en rayon."),
                        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } }, PRIX_INCOHERENTS.slice(0, 8).map((p, i) => {
                            const critique = p.prixVente <= 0 || Math.abs(p.ecartPct) >= 75;
                            return React.createElement("div", { key: i, className: "ec-row-hover", style: { display: "grid", gridTemplateColumns: "90px 1fr 70px 90px 90px 1fr", gap: 12, alignItems: "center", padding: "9px 10px", borderRadius: 8, background: critique ? "#FEF2F2" : "#FFFBEB" } },
                                React.createElement(SkuBadge, { sku: p.sku, size: 10 }),
                                React.createElement("div", { style: { fontWeight: 700, fontSize: 12 } }, p.ref),
                                React.createElement(GradePill, { grade: p.grade }),
                                React.createElement("div", { style: { textAlign: "right" } },
                                    React.createElement("div", { style: { fontSize: 10, color: "#888" } }, "Affich\u00E9"),
                                    React.createElement("div", { style: { fontWeight: 800, fontSize: 14, color: p.prixVente <= 0 ? RED : "#1A1A1A" } },
                                        p.prixVente,
                                        "\u20AC")),
                                React.createElement("div", { style: { textAlign: "right" } },
                                    React.createElement("div", { style: { fontSize: 10, color: "#888" } },
                                        "March\u00E9 (",
                                        p.grade,
                                        ")"),
                                    React.createElement("div", { style: { fontWeight: 800, fontSize: 14, color: "#0369A1" } },
                                        p.cibleMarche,
                                        "\u20AC")),
                                React.createElement("span", { style: { background: critique ? "#FEE2E2" : "#FEF3C7", color: critique ? RED : "#A16207", border: `1px solid ${critique ? "#FECACA" : "#FDE68A"}`, borderRadius: 20, padding: "4px 10px", fontSize: 11, fontWeight: 800, textAlign: "center", whiteSpace: "nowrap", justifySelf: "end" } }, p.prixVente <= 0 ? "🔴 Prix manquant/à 0€" : `${p.ecart >= 0 ? "+" : ""}${p.ecart}€ · ${p.ecart >= 0 ? "+" : ""}${p.ecartPct}%`));
                        })),
                        PRIX_INCOHERENTS.length > 8 && React.createElement("div", { style: { marginTop: 10, fontSize: 11, color: "#888", textAlign: "center" } },
                            "+",
                            PRIX_INCOHERENTS.length - 8,
                            " autre(s) article(s) avec un \u00E9cart \u2265",
                            SEUIL_INCOHERENCE_PCT,
                            "% \u00B7 direction Mon Stock pour tout revoir.")),
                    (() => {
                        const vendus = HISTORIQUE_ENRICHI.filter(p => p.statut === "VENDU");
                        const ancienVendu = vendus.filter(p => p.statutVente === "VIEUX").sort((a, b) => b.joursAvantVente - a.joursAvantVente);
                        if (!ancienVendu.length)
                            return null;
                        const nb = ancienVendu.length;
                        const margeRecuperee = Math.round(ancienVendu.reduce((s, p) => s + (p.marge || 0), 0));
                        const record = ancienVendu[0];
                        const cleMois = d => { const [, m, yRest] = d.split("/"); return `${yRest.slice(0, 4)}-${m}`; };
                        const dernierMois = vendus.reduce((max, p) => { const c = cleMois(p.venduLe); return c > max ? c : max; }, "");
                        const ceMoisCi = ancienVendu.filter(p => cleMois(p.venduLe) === dernierMois).length;
                        const paliers = [
                            { seuil: 150, label: "🏆 PLATINE", color: "#7C3AED", bg: "linear-gradient(135deg,#F5F3FF,#EDE9FE)" },
                            { seuil: 100, label: "🥇 OR", color: "#D97706", bg: "linear-gradient(135deg,#FFFBEB,#FEF3C7)" },
                            { seuil: 50, label: "🥈 ARGENT", color: "#6B7280", bg: "linear-gradient(135deg,#F9FAFB,#F3F4F6)" },
                            { seuil: 0, label: "🥉 BRONZE", color: "#B45309", bg: "linear-gradient(135deg,#FFF7ED,#FFEDD5)" },
                        ];
                        const palier = paliers.find(p => nb >= p.seuil);
                        const prochain = paliers.slice().reverse().find(p => p.seuil > nb);
                        return React.createElement(Card, { style: { marginTop: 14, borderLeft: `5px solid ${palier.color}`, background: palier.bg } },
                            React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 14 } },
                                React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12 } },
                                    React.createElement("span", { style: { fontSize: 34 } }, "\uD83C\uDFC5"),
                                    React.createElement("div", null,
                                        React.createElement("div", { style: { fontSize: 11, fontWeight: 800, color: palier.color, textTransform: "uppercase", letterSpacing: "0.5px" } }, "Achievement d\u00E9bloqu\u00E9"),
                                        React.createElement("div", { style: { fontWeight: 900, fontSize: 17 } }, "Chasseur de vieux stock"))),
                                React.createElement("span", { style: { background: WHITE, border: `1.5px solid ${palier.color}`, color: palier.color, borderRadius: 20, padding: "5px 14px", fontWeight: 900, fontSize: 13, whiteSpace: "nowrap" } }, palier.label)),
                            React.createElement("div", { className: "grid-4", style: { marginBottom: 14 } },
                                React.createElement("div", { style: { background: "rgba(255,255,255,0.65)", borderRadius: 12, padding: "12px 14px", textAlign: "center" } },
                                    React.createElement("div", { style: { fontWeight: 900, fontSize: 26, color: palier.color, lineHeight: 1 } }, nb),
                                    React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "#666", marginTop: 4 } }, "Vieux stock (\u226560j) vendus au total")),
                                React.createElement("div", { style: { background: "rgba(255,255,255,0.65)", borderRadius: 12, padding: "12px 14px", textAlign: "center" } },
                                    React.createElement("div", { style: { fontWeight: 900, fontSize: 26, color: "#2563EB", lineHeight: 1 } }, ceMoisCi),
                                    React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "#666", marginTop: 4 } }, "Dont ce mois-ci")),
                                React.createElement("div", { style: { background: "rgba(255,255,255,0.65)", borderRadius: 12, padding: "12px 14px", textAlign: "center" } },
                                    React.createElement("div", { style: { fontWeight: 900, fontSize: 26, color: "#059669", lineHeight: 1 } },
                                        "+",
                                        margeRecuperee.toLocaleString("fr-FR"),
                                        "\u20AC"),
                                    React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "#666", marginTop: 4 } }, "Marge r\u00E9cup\u00E9r\u00E9e sur ce stock")),
                                React.createElement("div", { style: { background: "rgba(255,255,255,0.65)", borderRadius: 12, padding: "12px 14px", textAlign: "center" } },
                                    React.createElement("div", { style: { fontWeight: 900, fontSize: 26, color: RED, lineHeight: 1 } },
                                        record.joursAvantVente,
                                        "j"),
                                    React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "#666", marginTop: 4 } }, "Record \u00B7 le plus vieux vendu"))),
                            React.createElement("div", { style: { background: "rgba(255,255,255,0.75)", borderRadius: 10, padding: "10px 14px", fontSize: 12, marginBottom: prochain ? 12 : 0 } },
                                "\uD83C\uDFC6 ",
                                React.createElement("b", null, "Sauvetage record :"),
                                " ",
                                record.ref,
                                " \u00B7 achet\u00E9 le ",
                                record.dateAchat,
                                ", rest\u00E9 ",
                                React.createElement("b", null,
                                    record.joursAvantVente,
                                    " jours"),
                                " en rayon avant de finalement se vendre le ",
                                record.venduLe.split(" ")[0],
                                "."),
                            prochain && React.createElement("div", null,
                                React.createElement("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700, color: "#666", marginBottom: 5 } },
                                    React.createElement("span", null,
                                        "Prochain palier \u00B7 ",
                                        prochain.label,
                                        " \u00E0 ",
                                        prochain.seuil,
                                        " ventes de vieux stock"),
                                    React.createElement("span", null,
                                        nb,
                                        "/",
                                        prochain.seuil)),
                                React.createElement("div", { style: { height: 8, background: "rgba(0,0,0,0.08)", borderRadius: 6, overflow: "hidden" } },
                                    React.createElement("div", { style: { height: "100%", width: `${Math.min(100, Math.round(nb / prochain.seuil * 100))}%`, borderRadius: 6, background: palier.color, transition: "width .6s" } }))));
                    })()),
                tab === "ventes" && React.createElement("div", null,
                    React.createElement("div", { className: "grid-4", style: { marginBottom: 16 } },
                        React.createElement(KPI, { small: true, icon: "\uD83D\uDED2", label: "Ventes r\u00E9elles", value: VENTES_BRUTES, sub: "T\u00E9l\u00E9phones \u00B7 transactions qty > 0 uniquement", color: RED }),
                        React.createElement(KPI, { small: true, icon: "\uD83D\uDCB0", label: "CA NET", value: `${CA_NET_TEL.toLocaleString("fr-FR")}€`, sub: `Brut ${CA_BRUT_TEL.toLocaleString("fr-FR")}€ - retours (téléphones)`, color: "#2563EB" }),
                        React.createElement(KPI, { small: true, icon: "\uD83C\uDFF7\uFE0F", label: "PM vente", value: `${PM_VENTE}€`, sub: `Achat moy. ${PU_ACHAT}€`, color: "#059669" }),
                        React.createElement(KPI, { small: true, icon: "\uD83D\uDCCA", label: "Marge moy/vente", value: `${Math.round(MARGE_BRUTE_TEL / VENTES_BRUTES)}€`, sub: `${Math.round(MARGE_BRUTE_TEL / CA_BRUT_TEL * 100)}% du prix de vente`, color: "#D97706" })),
                    React.createElement("div", { className: "grid-c2", style: { marginBottom: 14 } },
                        React.createElement(Card, null,
                            React.createElement(SectionTitle, null, "\uD83D\uDCB5 R\u00E9partition par tranche de prix (ventes)"),
                            React.createElement(ResponsiveContainer, { width: "100%", height: 200 },
                                React.createElement(BarChart, { data: TRANCHES_PRIX, layout: "vertical" },
                                    React.createElement(XAxis, { type: "number", tick: { fontSize: 11 } }),
                                    React.createElement(YAxis, { type: "category", dataKey: "tranche", tick: { fontSize: 11 }, width: 75 }),
                                    React.createElement(Tooltip, { formatter: v => [v, "Ventes"] }),
                                    React.createElement(Bar, { dataKey: "n", radius: [0, 4, 4, 0] }, TRANCHES_PRIX.map((e, i) => React.createElement(Cell, { key: i, fill: e.color }))))),
                            React.createElement("div", { className: "grid-3", style: { marginTop: 10 } }, TRANCHES_PRIX.map(t => React.createElement("div", { key: t.tranche, style: { background: "#F9FAFB", borderRadius: 8, padding: "6px 8px", textAlign: "center", borderTop: `3px solid ${t.color}` } },
                                React.createElement("div", { style: { fontWeight: 800, fontSize: 14, color: t.color } }, t.n),
                                React.createElement("div", { style: { fontSize: 10, color: "#888" } }, t.tranche))))),
                        React.createElement(Card, null,
                            React.createElement(SectionTitle, null, "\uD83C\uDFC6 Performance par marque (ventes)"),
                            DATA_MARQUES_VENTES.map((m, i) => React.createElement("div", { key: m.brand, style: { display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: i < DATA_MARQUES_VENTES.length - 1 ? "1px solid #F5F5F5" : "none" } },
                                React.createElement(BrandBadge, { brand: m.brand }),
                                React.createElement("div", { style: { flex: 1 } },
                                    React.createElement("div", { style: { height: 6, background: "#F0F0F0", borderRadius: 4 } },
                                        React.createElement("div", { style: { height: "100%", borderRadius: 4, width: `${Math.round(m.ventes / 221 * 100)}%`, background: BRAND_C[m.brand] || "#888" } }))),
                                React.createElement("div", { style: { display: "flex", gap: 10, fontSize: 11, color: "#888", whiteSpace: "nowrap" } },
                                    React.createElement("span", null,
                                        React.createElement("b", { style: { color: "#1A1A1A" } }, m.ventes),
                                        " v"),
                                    React.createElement("span", null,
                                        React.createElement("b", { style: { color: "#059669" } },
                                            "+",
                                            m.marge,
                                            "\u20AC")),
                                    m.txRet > 0 && React.createElement(RetourBadge, { pct: m.txRet })))))),
                    React.createElement(Card, null,
                        React.createElement(SectionTitle, null, "\uD83D\uDD25 Top 10 produits les plus vendus"),
                        React.createElement("div", { style: { overflow: "hidden", borderRadius: 10, border: "1px solid #F0F0F0" } },
                            React.createElement("table", { style: { width: "100%", borderCollapse: "collapse" } },
                                React.createElement("thead", null,
                                    React.createElement("tr", { style: { background: RED } }, ["#", "RÉFÉRENCE", "MARQUE", "VENTES", "RETOURS", "PRIX MOYEN", "MARGE MOY."].map(h => React.createElement("th", { key: h, style: { padding: "9px 12px", textAlign: "left", fontSize: 10, color: WHITE, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.4px" } }, h)))),
                                React.createElement("tbody", null, TOP_PRODUITS.map((p, i) => React.createElement("tr", { key: i, className: "ec-row-hover", style: { background: i % 2 === 0 ? WHITE : "#FAFAFA", borderBottom: "1px solid #F5F5F5" } },
                                    React.createElement("td", { style: { padding: "10px 12px", color: "#aaa", fontWeight: 700, fontSize: 12 } }, i + 1),
                                    React.createElement("td", { style: { padding: "10px 12px", fontWeight: 800, fontSize: 12, letterSpacing: "0.2px" } }, p.ref),
                                    React.createElement("td", { style: { padding: "10px 12px" } },
                                        React.createElement(BrandBadge, { brand: p.brand })),
                                    React.createElement("td", { style: { padding: "10px 12px", fontWeight: 800, color: RED, fontSize: 14 } }, p.ventes),
                                    React.createElement("td", { style: { padding: "10px 12px" } }, p.retours > 0 ? React.createElement(RetourBadge, { pct: pctSafe(p.retours, p.ventes) }) : React.createElement("span", { style: { color: "#059669", fontWeight: 700, fontSize: 11 } }, "\u2713 0")),
                                    React.createElement("td", { style: { padding: "10px 12px", fontWeight: 700, color: "#2563EB" } },
                                        p.pm,
                                        "\u20AC"),
                                    React.createElement("td", { style: { padding: "10px 12px", fontWeight: 800, color: "#059669" } },
                                        "+",
                                        p.marge,
                                        "\u20AC"))))))),
                    (() => {
                        const ventFiltered = sortRows(HISTORIQUE_ENRICHI.filter(p => p.statut === "VENDU" && matchesQuery(p, ventSearch)), sortVentes.key, sortVentes.dir);
                        const ventPageClamped = Math.min(Math.max(1, ventPage), Math.max(1, Math.ceil(ventFiltered.length / PAGE_SIZE)));
                        const ventPageRows = ventFiltered.slice((ventPageClamped - 1) * PAGE_SIZE, ventPageClamped * PAGE_SIZE);
                        return React.createElement(Card, { style: { marginTop: 14 } },
                            React.createElement(SectionTitle, null, "\uD83D\uDD0E Ventes d\u00E9taill\u00E9es \u00B7 recherche par SKU/gencode"),
                            React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 12 } },
                                React.createElement("input", { value: ventSearch, onChange: e => { setVentSearch(e.target.value); setVentPage(1); }, placeholder: "\uD83D\uDD0D SKU, gencode, r\u00E9f\u00E9rence, note\u2026", style: { border: "1px solid #E5E7EB", borderRadius: 24, padding: "7px 14px", fontSize: 13, outline: "none", flex: 1, minWidth: 180 } }),
                                React.createElement("span", { style: { fontSize: 12, color: "#888", fontWeight: 600 } },
                                    ventFiltered.length,
                                    " vente(s)")),
                            React.createElement("div", { className: "ec-hscroll", style: { borderRadius: 10, border: "1px solid #F0F0F0", overflow: "hidden" } },
                                React.createElement("div", { style: { minWidth: 820, background: "#1A1A1A", padding: "9px 16px", display: "grid", gridTemplateColumns: "110px 1fr 90px 100px 100px 80px 80px", gap: 12 } },
                                    React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase", letterSpacing: "0.5px" } }, "SKU"),
                                    React.createElement(DivSort, { label: "R\u00C9F\u00C9RENCE", sortKey: "ref", sort: sortVentes, onSort: onSortVentes }),
                                    React.createElement(DivSort, { label: "MARQUE", sortKey: "brand", sort: sortVentes, onSort: onSortVentes }),
                                    React.createElement(DivSort, { label: "ACHET\u00C9 LE", sortKey: "dateAchat", sort: sortVentes, onSort: onSortVentes }),
                                    React.createElement(DivSort, { label: "VENDU LE", sortKey: "venduLe", sort: sortVentes, onSort: onSortVentes }),
                                    React.createElement(DivSort, { label: "PRIX VENTE", sortKey: "prixVente", sort: sortVentes, onSort: onSortVentes }),
                                    React.createElement(DivSort, { label: "MARGE", sortKey: "marge", sort: sortVentes, onSort: onSortVentes })),
                                ventPageRows.map((p, i) => React.createElement("div", { key: i, className: "ec-row-hover", style: { minWidth: 820, padding: "9px 16px", display: "grid", gridTemplateColumns: "110px 1fr 90px 100px 100px 80px 80px", gap: 12, alignItems: "center", borderBottom: "1px solid #F5F5F5", background: i % 2 === 0 ? WHITE : "#FAFAFA" } },
                                    React.createElement(SkuBadge, { sku: p.sku, size: 10 }),
                                    React.createElement("div", { style: { fontWeight: 700, fontSize: 12 } }, p.ref),
                                    React.createElement(BrandBadge, { brand: p.brand }),
                                    React.createElement("span", { style: { fontSize: 11, color: "#888" } }, p.dateAchat),
                                    React.createElement("span", { style: { fontSize: 11, color: "#888" } }, p.venduLe || ""),
                                    React.createElement("span", { style: { fontSize: 12, fontWeight: 700 } }, p.prixVente ? `${p.prixVente}€` : ""),
                                    React.createElement("span", { style: { fontSize: 12, fontWeight: 800, color: p.marge != null && p.marge < 0 ? RED : "#059669" } }, p.marge != null ? `${p.marge >= 0 ? "+" : ""}${Math.round(p.marge)}€` : ""))),
                                ventFiltered.length === 0 && React.createElement("div", { style: { padding: "36px", textAlign: "center", color: "#ccc" } },
                                    React.createElement("div", { style: { fontSize: 30, marginBottom: 6 } }, "\uD83D\uDCED"),
                                    "Aucune vente trouv\u00E9e")),
                            React.createElement(Pagination, { page: ventPageClamped, setPage: setVentPage, total: ventFiltered.length }));
                    })()),
                tab === "stock" && React.createElement("div", null,
                    React.createElement(InfoBox, { icon: "\uD83D\uDD04", color: "#0891B2", bg: "#ECFEFF", border: "#A5F3FC", short: React.createElement(React.Fragment, null,
                            React.createElement("b", null, "Rotation"),
                            " et ",
                            React.createElement("b", null, "rentabilit\u00E9"),
                            " ajout\u00E9es par article (demande manager 10/07)"), full: React.createElement(React.Fragment, null,
                            React.createElement("b", null, "Rentabilit\u00E9"),
                            " : score sur 10 d\u00E9j\u00E0 utilis\u00E9 dans l'onglet \"Score rentabilit\u00E9\" (Marge % \u00D72 + Marge \u20AC \u00D71.5 + \u00C2ge en rayon invers\u00E9 \u00D72 + Grade \u00D72 + Taux retour invers\u00E9 \u00D71.5). ",
                            React.createElement("b", null, "Rotation"),
                            " : PAS un chiffre officiel Kyklos \u2014 calcul maison \u00E0 partir de nos ventes r\u00E9elles (HISTORIQUE_VENDUS). Pour chaque mod\u00E8le, d\u00E9lai moyen r\u00E9el entre achat et vente ; pour un article encore en stock, % restant = 100 \u2212 (\u00E2ge actuel \u00F7 d\u00E9lai moyen du mod\u00E8le \u00D7 100). N\u00E9gatif = d\u00E9j\u00E0 au-del\u00E0 du d\u00E9lai moyen habituel pour CE mod\u00E8le. Mod\u00E8les avec moins de 3 ventes historiques : affich\u00E9 \"\u2014\", \u00E9chantillon jug\u00E9 trop faible pour un chiffre fiable.") }),
                    React.createElement(Card, { style: { marginBottom: 12, padding: "12px 16px" } },
                        React.createElement("div", { style: { display: "flex", gap: 5, marginBottom: 10 } }, [["EN_STOCK", `📦 En stock (${nbEnStock})`], ["VENDUS", `✅ Vendus (${nbVendus})`], ["TOUS", `Tous (${nbEnStock + nbVendus})`]].map(([v, lbl]) => React.createElement("button", { key: v, onClick: () => setStockView(v), style: { background: stockView === v ? "#1A1A1A" : "#F0F0F0", color: stockView === v ? WHITE : "#666", border: "none", borderRadius: 20, padding: "7px 14px", fontSize: 12, fontWeight: 800, cursor: "pointer" } }, lbl))),
                        React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" } },
                            React.createElement("input", { value: search, onChange: e => setSearch(e.target.value), placeholder: "\uD83D\uDD0D R\u00E9f\u00E9rence, couleur, grade, n\u00B0 de s\u00E9rie, note\u2026", style: { border: "1px solid #E5E7EB", borderRadius: 24, padding: "7px 14px", fontSize: 13, outline: "none", flex: 1, minWidth: 180 } }),
                            React.createElement("div", { style: { display: "flex", gap: 5, flexWrap: "wrap" } }, ["TOUS", "A", "B", "C", "D"].map(g => {
                                const active = gradeF === g, gd = g === "TOUS" ? null : GRADES[g];
                                return React.createElement("button", { key: g, onClick: () => setGradeF(g), style: { background: active ? (g === "TOUS" ? "#1A1A1A" : gd.dot) : (g === "TOUS" ? "#F0F0F0" : gd.bg), color: active ? WHITE : (g === "TOUS" ? "#666" : gd.color), border: "none", borderRadius: 20, padding: "6px 12px", fontSize: 12, fontWeight: 800, cursor: "pointer" } }, g === "TOUS" ? "Tous grades" : `G.${g} (${gradeCount(g)})`);
                            })),
                            React.createElement("div", { style: { display: "flex", gap: 5, flexWrap: "wrap" } }, brands.map(b => React.createElement("button", { key: b, onClick: () => setBrandF(b), style: { background: brandF === b ? (BRAND_C[b] || RED) : "#F0F0F0", color: brandF === b ? WHITE : "#666", border: "none", borderRadius: 20, padding: "6px 11px", fontSize: 11, fontWeight: 700, cursor: "pointer" } }, b))),
                            React.createElement("span", { style: { fontSize: 12, color: "#888", fontWeight: 600, marginLeft: "auto" } },
                                filtered.length,
                                " article(s)"))),
                    React.createElement(Card, { style: { padding: 0, overflow: "hidden" } },
                        React.createElement("div", { className: "ec-hscroll" },
                            React.createElement("div", { style: { minWidth: 1020, background: RED, padding: "9px 16px", display: "grid", gridTemplateColumns: "70px 1fr 75px 65px 65px 95px 95px 90px 70px", gap: 10 } },
                                React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase", letterSpacing: "0.5px" } }, "SKU"),
                                React.createElement(DivSort, { label: "R\u00C9F\u00C9RENCE", sortKey: "ref", sort: sortStock, onSort: onSortStock }),
                                React.createElement(DivSort, { label: "MARQUE", sortKey: "brand", sort: sortStock, onSort: onSortStock }),
                                React.createElement(DivSort, { label: "GRADE", sortKey: "grade", sort: sortStock, onSort: onSortStock }),
                                React.createElement(DivSort, { label: "\u00C2GE", sortKey: "jours", sort: sortStock, onSort: onSortStock }),
                                React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase", letterSpacing: "0.5px" }, title: "% du d\u00E9lai moyen de vente de ce mod\u00E8le qu'il reste avant d'\u00EAtre 'dans la moyenne' \u2014 cf. bandeau d'explication" }, "ROTATION"),
                                React.createElement(DivSort, { label: "RENTABILIT\u00C9", sortKey: "score", sort: sortStock, onSort: onSortStock }),
                                React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase", letterSpacing: "0.5px" } }, "RECHERCHER SUR"),
                                React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase", letterSpacing: "0.5px" } }, "\u00C9TIQUETTE")),
                            filtered.map((p, i) => React.createElement("div", { key: i, className: "ec-row-hover", style: { minWidth: 1020, padding: "10px 16px", display: "grid", gridTemplateColumns: "70px 1fr 75px 65px 65px 95px 95px 90px 70px", gap: 10, alignItems: "center", borderBottom: "1px solid #F5F5F5", background: p.venduLe ? "#F9FAFB" : (i % 2 === 0 ? WHITE : "#FAFAFA") } },
                                React.createElement(SkuBadge, { sku: p.sku, size: 11 }),
                                React.createElement("div", null,
                                    React.createElement("div", { style: { fontWeight: 700, fontSize: 12, letterSpacing: "0.2px" } }, p.ref),
                                    React.createElement("div", { style: { fontSize: 10, color: "#888", marginTop: 1 } },
                                        "Achet\u00E9 le ",
                                        p.dateAchat),
                                    !p.venduLe && p.prixVente != null && React.createElement("div", { style: { fontSize: 11, color: "#1A1A1A", fontWeight: 800, marginTop: 1 } },
                                        "\uD83D\uDCB0 ",
                                        p.prixVente,
                                        "\u20AC"),
                                    p.venduLe && React.createElement("div", { style: { fontSize: 10, color: "#059669", fontWeight: 700, marginTop: 1 } },
                                        "\u2705 Vendu le ",
                                        p.venduLe.split(" ")[0],
                                        " \u00B7 ",
                                        p.prixVente,
                                        "\u20AC"),
                                    p.note && React.createElement("div", { style: { fontSize: 10, color: p.venduLe ? "#6B7280" : "#D97706", fontWeight: 700, marginTop: 2 } },
                                        "\u26A0\uFE0F ",
                                        p.note)),
                                React.createElement(BrandBadge, { brand: p.brand }),
                                React.createElement(GradePill, { grade: p.grade }),
                                p.venduLe ? React.createElement("span", { style: { background: "#DC2626", color: WHITE, borderRadius: 8, padding: "3px 8px", fontSize: 10, fontWeight: 900, textAlign: "center" } }, "VENDU") : React.createElement(AgeBadge, { jours: p.jours, statut: p.statut }),
                                p.venduLe ? React.createElement("span", { style: { fontSize: 10.5, color: "#ccc" } }, "\u2014") : React.createElement(RotationBadge, { p: p }),
                                React.createElement(RentabiliteBadge, { score: p.score }),
                                React.createElement(PlatformLinks, { query: p.ref, mini: true }),
                                !p.venduLe && React.createElement(PrintLabelBtn, { p: p, mini: true, onClick: openLabelEditor }))),
                            filtered.length === 0 && React.createElement("div", { style: { padding: "36px", textAlign: "center", color: "#ccc" } },
                                React.createElement("div", { style: { fontSize: 30, marginBottom: 6 } }, "\uD83D\uDCED"),
                                "Aucun article trouv\u00E9")))),
                tab === "retours" && React.createElement("div", null,
                    React.createElement("div", { style: { background: "#FFFBEB", border: "1.5px solid #FDE68A", borderRadius: 12, padding: "12px 16px", marginBottom: 16, fontSize: 12, color: "#A16207", fontWeight: 600 } },
                        "\u26A0\uFE0F ",
                        React.createElement("b", null, "Important :"),
                        " Les ",
                        RETOURS_NB,
                        " retours (t\u00E9l\u00E9phones) ne sont PAS comptabilis\u00E9s dans les ",
                        VENTES_BRUTES,
                        " ventes. Ils repr\u00E9sentent ",
                        React.createElement("b", null,
                            CA_RETOURS_TEL.toLocaleString("fr-FR"),
                            "\u20AC"),
                        " de CA annul\u00E9 et ",
                        React.createElement("b", null,
                            MARGE_RETOURS_TEL.toLocaleString("fr-FR"),
                            "\u20AC"),
                        " de marge perdue."),
                    React.createElement("div", { className: "grid-4", style: { marginBottom: 16 } },
                        React.createElement(KPI, { small: true, icon: "\u21A9\uFE0F", label: "Retours totaux", value: RETOURS_NB, sub: `Séparés des ${VENTES_BRUTES} ventes`, color: "#D97706" }),
                        React.createElement(KPI, { small: true, icon: "\uD83D\uDCC9", label: "CA annul\u00E9", value: `-${CA_RETOURS_TEL.toLocaleString("fr-FR")}€`, sub: `Sur CA brut ${CA_BRUT_TEL.toLocaleString("fr-FR")}€`, color: RED }),
                        React.createElement(KPI, { small: true, icon: "\uD83D\uDCB8", label: "Marge perdue", value: `-${MARGE_RETOURS_TEL.toLocaleString("fr-FR")}€`, sub: "Impact sur r\u00E9sultat", color: RED }),
                        React.createElement(KPI, { small: true, icon: "\uD83D\uDCCA", label: "Taux retour", value: `${Math.round(RETOURS_NB / VENTES_BRUTES * 100)}%`, sub: MOTIFS_RETOUR.map(m => { var _a; return `${((_a = m.motif.match(/\(([^)]+)\)/)) === null || _a === void 0 ? void 0 : _a[1]) || m.motif} ${m.n}`; }).join(" · "), color: "#D97706" })),
                    React.createElement("div", { className: "grid-c3", style: { marginBottom: 14 } },
                        React.createElement(Card, null,
                            React.createElement(SectionTitle, null, "\uD83D\uDCCB Motifs de retour"),
                            React.createElement(ResponsiveContainer, { width: "100%", height: 180 },
                                React.createElement(PieChart, null,
                                    React.createElement(Pie, { data: MOTIFS_RETOUR, cx: "50%", cy: "50%", outerRadius: 70, paddingAngle: 4, dataKey: "n" }, MOTIFS_RETOUR.map((e, i) => React.createElement(Cell, { key: i, fill: e.color }))),
                                    React.createElement(Tooltip, { content: React.createElement(PieTooltip, null), formatter: (v, n) => [v, n] }))),
                            MOTIFS_RETOUR.map(m => React.createElement("div", { key: m.motif, style: { padding: "6px 0", borderBottom: "1px solid #F5F5F5" } },
                                React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                                    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, fontSize: 12 } },
                                        React.createElement("span", { style: { width: 8, height: 8, borderRadius: "50%", background: m.color } }),
                                        m.motif),
                                    React.createElement("b", { style: { color: m.color, fontSize: 14 } }, m.n)),
                                React.createElement("div", { style: { fontSize: 10.5, color: "#888", marginTop: 2, paddingLeft: 14 } }, m.explain)))),
                        React.createElement(Card, null,
                            React.createElement(SectionTitle, null, "\uD83C\uDFF7\uFE0F Taux retour par marque"),
                            React.createElement(ResponsiveContainer, { width: "100%", height: 180 },
                                React.createElement(BarChart, { data: DATA_MARQUES_VENTES.filter(m => m.retours > 0).sort((a, b) => b.txRet - a.txRet), layout: "vertical" },
                                    React.createElement(XAxis, { type: "number", tickFormatter: v => `${v}%`, tick: { fontSize: 10 }, domain: [0, 30] }),
                                    React.createElement(YAxis, { type: "category", dataKey: "brand", tick: { fontSize: 11 }, width: 65 }),
                                    React.createElement(Tooltip, { formatter: v => [`${v}%`, "Taux retour"] }),
                                    React.createElement(Bar, { dataKey: "txRet", radius: [0, 4, 4, 0] }, DATA_MARQUES_VENTES.filter(m => m.retours > 0).sort((a, b) => b.txRet - a.txRet).map((m, i) => React.createElement(Cell, { key: i, fill: m.txRet >= 20 ? RED : m.txRet >= 15 ? "#F59E0B" : "#059669" })))))),
                        React.createElement(Card, null,
                            React.createElement(SectionTitle, null, "\uD83D\uDCC5 Retours vs Ventes / mois"),
                            React.createElement(ResponsiveContainer, { width: "100%", height: 180 },
                                React.createElement(BarChart, { data: DATA_MOIS },
                                    React.createElement(XAxis, { dataKey: "mois", tick: { fontSize: 10 } }),
                                    React.createElement(YAxis, { tick: { fontSize: 10 } }),
                                    React.createElement(Tooltip, null),
                                    React.createElement(Bar, { dataKey: "ventes", fill: RED, opacity: 0.3, radius: [2, 2, 0, 0], name: "Ventes" }),
                                    React.createElement(Bar, { dataKey: "retours", fill: "#EF4444", radius: [2, 2, 0, 0], name: "Retours" }))),
                            React.createElement("div", { style: { display: "flex", gap: 12, fontSize: 11, color: "#888", marginTop: 8 } },
                                React.createElement("span", null,
                                    React.createElement("span", { style: { display: "inline-block", width: 10, height: 10, background: RED, opacity: .3, borderRadius: 2, marginRight: 4 } }),
                                    "Ventes"),
                                React.createElement("span", null,
                                    React.createElement("span", { style: { display: "inline-block", width: 10, height: 10, background: "#EF4444", borderRadius: 2, marginRight: 4 } }),
                                    "Retours")))),
                    React.createElement(Card, null,
                        React.createElement(SectionTitle, null, "\uD83D\uDD34 Produits \u00E0 surveiller \u00B7 taux de retour \u00E9lev\u00E9"),
                        React.createElement("div", { style: { overflow: "hidden", borderRadius: 10, border: "1px solid #F0F0F0" } },
                            React.createElement("table", { style: { width: "100%", borderCollapse: "collapse" } },
                                React.createElement("thead", null,
                                    React.createElement("tr", { style: { background: "#1A1A1A" } }, ["RÉFÉRENCE", "MARQUE", "VENTES", "RETOURS", "TAUX", "MOTIF", "ACTION"].map(h => React.createElement("th", { key: h, style: { padding: "9px 12px", textAlign: "left", fontSize: 10, color: WHITE, fontWeight: 800, textTransform: "uppercase" } }, h)))),
                                React.createElement("tbody", null, RETOURS_PRODUITS.map((p, i) => {
                                    const alertC = p.txRet >= 50 ? RED : p.txRet >= 33 ? "#D97706" : "#059669";
                                    return React.createElement("tr", { key: i, className: "ec-row-hover", style: { background: i % 2 === 0 ? WHITE : "#FAFAFA", borderBottom: "1px solid #F5F5F5", borderLeft: `4px solid ${alertC}` } },
                                        React.createElement("td", { style: { padding: "10px 12px", fontWeight: 800, fontSize: 11, letterSpacing: "0.2px" } }, p.ref),
                                        React.createElement("td", { style: { padding: "10px 12px" } },
                                            React.createElement(BrandBadge, { brand: p.brand })),
                                        React.createElement("td", { style: { padding: "10px 12px", fontWeight: 700 } }, p.ventes),
                                        React.createElement("td", { style: { padding: "10px 12px", fontWeight: 800, color: RED } }, p.retours),
                                        React.createElement("td", { style: { padding: "10px 12px" } },
                                            React.createElement(RetourBadge, { pct: p.txRet })),
                                        React.createElement("td", { style: { padding: "10px 12px", fontSize: 11, color: "#888", maxWidth: 220 } },
                                            React.createElement("div", { style: { fontWeight: 700, color: "#555" } }, p.motif),
                                            React.createElement("div", { style: { fontSize: 10.5, marginTop: 1 } }, explainMotif(p.motif))),
                                        React.createElement("td", { style: { padding: "10px 12px" } },
                                            React.createElement(PlatformLinks, { query: p.ref, mini: true })));
                                })))),
                        React.createElement("div", { style: { marginTop: 12, padding: "12px 14px", background: "#FEF2F2", borderRadius: 10, border: "1px solid #FECACA" } },
                            React.createElement("b", { style: { color: RED } }, "\u26A0\uFE0F Produit net n\u00E9gatif :"),
                            " ",
                            React.createElement("span", { style: { fontSize: 12, color: "#666" } }, " SAMSUNG GALAXY A53 5G NOIR 128 GO \u00B7 bilan n\u00E9gatif sur la p\u00E9riode. \u00C0 \u00E9viter \u00E0 l'achat ou reconditionner avant revente.")),
                        React.createElement("div", { style: { marginTop: 8, padding: "10px 14px", background: "#F9FAFB", borderRadius: 10, border: "1px solid #E5E7EB", fontSize: 11, color: "#888" } }, "\u2139\uFE0F Les motifs d\u00E9taill\u00E9s par unit\u00E9 (au-del\u00E0 de RETR/DEFE/ERRC) ne sont pas remont\u00E9s par les exports de caisse actuels. Pour un vrai \"pourquoi\" par t\u00E9l\u00E9phone, il faudrait que l'\u00E9quipe note un motif pr\u00E9cis \u00E0 chaque retour (ex: \"batterie\", \"n'aime pas la couleur\", \"trouv\u00E9 moins cher ailleurs\"\u2026).")),
                    (() => {
                        const retFiltered = sortRows(RETOURS_DETAIL.filter(p => matchesQuery(p, retSearch)), sortRetours.key, sortRetours.dir);
                        const retPageClamped = Math.min(Math.max(1, retPage), Math.max(1, Math.ceil(retFiltered.length / PAGE_SIZE)));
                        const retPageRows = retFiltered.slice((retPageClamped - 1) * PAGE_SIZE, retPageClamped * PAGE_SIZE);
                        return React.createElement(Card, { style: { marginTop: 14 } },
                            React.createElement(SectionTitle, null, "\uD83D\uDD0E Retours d\u00E9taill\u00E9s \u00B7 recherche par SKU/gencode"),
                            React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 12 } },
                                React.createElement("input", { value: retSearch, onChange: e => { setRetSearch(e.target.value); setRetPage(1); }, placeholder: "\uD83D\uDD0D SKU, gencode, r\u00E9f\u00E9rence, motif, note\u2026", style: { border: "1px solid #E5E7EB", borderRadius: 24, padding: "7px 14px", fontSize: 13, outline: "none", flex: 1, minWidth: 180 } }),
                                React.createElement("span", { style: { fontSize: 12, color: "#888", fontWeight: 600 } },
                                    retFiltered.length,
                                    " retour(s)")),
                            React.createElement("div", { className: "ec-hscroll", style: { borderRadius: 10, border: "1px solid #F0F0F0", overflow: "hidden" } },
                                React.createElement("div", { style: { minWidth: 820, background: "#1A1A1A", padding: "9px 16px", display: "grid", gridTemplateColumns: "110px 1fr 90px 110px 90px 1fr 80px 80px", gap: 12 } },
                                    React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase", letterSpacing: "0.5px" } }, "SKU"),
                                    React.createElement(DivSort, { label: "R\u00C9F\u00C9RENCE", sortKey: "ref", sort: sortRetours, onSort: onSortRetours }),
                                    React.createElement(DivSort, { label: "MARQUE", sortKey: "brand", sort: sortRetours, onSort: onSortRetours }),
                                    React.createElement(DivSort, { label: "DATE RETOUR", sortKey: "dateRetour", sort: sortRetours, onSort: onSortRetours }),
                                    React.createElement(DivSort, { label: "MOTIF", sortKey: "motif", sort: sortRetours, onSort: onSortRetours }),
                                    React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase", letterSpacing: "0.5px" } }, "NOTE"),
                                    React.createElement(DivSort, { label: "VENTE", sortKey: "prixVente", sort: sortRetours, onSort: onSortRetours }),
                                    React.createElement(DivSort, { label: "MARGE", sortKey: "marge", sort: sortRetours, onSort: onSortRetours })),
                                retPageRows.map((p, i) => React.createElement("div", { key: i, className: "ec-row-hover", style: { minWidth: 820, padding: "9px 16px", display: "grid", gridTemplateColumns: "110px 1fr 90px 110px 90px 1fr 80px 80px", gap: 12, alignItems: "center", borderBottom: "1px solid #F5F5F5", background: i % 2 === 0 ? WHITE : "#FAFAFA" } },
                                    React.createElement(SkuBadge, { sku: p.sku, size: 10 }),
                                    React.createElement("div", { style: { fontWeight: 700, fontSize: 12 } }, p.ref),
                                    React.createElement(BrandBadge, { brand: p.brand }),
                                    React.createElement("span", { style: { fontSize: 11, color: "#888" } }, p.dateRetour),
                                    React.createElement("span", { style: { background: "#FEF2F2", color: RED, borderRadius: 20, padding: "2px 9px", fontSize: 10, fontWeight: 800, textAlign: "center", whiteSpace: "nowrap" } }, p.motif),
                                    React.createElement("span", { style: { fontSize: 11, color: "#A16207", fontWeight: 600 } }, p.note),
                                    React.createElement("span", { style: { fontSize: 12, fontWeight: 700 } }, p.prixVente ? `${p.prixVente}€` : ""),
                                    React.createElement("span", { style: { fontSize: 12, fontWeight: 800, color: RED } }, p.marge != null ? `${Math.round(p.marge)}€` : ""))),
                                retFiltered.length === 0 && React.createElement("div", { style: { padding: "36px", textAlign: "center", color: "#ccc" } },
                                    React.createElement("div", { style: { fontSize: 30, marginBottom: 6 } }, "\uD83D\uDCED"),
                                    "Aucun retour trouv\u00E9")),
                            React.createElement(Pagination, { page: retPageClamped, setPage: setRetPage, total: retFiltered.length }));
                    })(),
                    (() => {
                        const foldables = RETOURS_PRODUITS.filter(p => /FOLD|FLIP/i.test(p.ref));
                        const apple = DATA_MARQUES_VENTES.find(m => m.brand === "APPLE"), samsung = DATA_MARQUES_VENTES.find(m => m.brand === "SAMSUNG");
                        return React.createElement(Card, { style: { marginTop: 14, borderLeft: "5px solid #7C3AED" } },
                            React.createElement(SectionTitle, { color: "#7C3AED" }, "\uD83E\uDDE9 Mod\u00E8les \u00E0 surveiller de pr\u00E8s"),
                            foldables.length > 0 && React.createElement("div", { style: { background: "#F5F3FF", border: "1px solid #DDD6FE", borderRadius: 10, padding: "11px 14px", marginBottom: 10 } },
                                React.createElement("div", { style: { fontWeight: 800, fontSize: 12, color: "#6D28D9", marginBottom: 4 } }, "\uD83D\uDCF1 Foldables \u00B7 retours tr\u00E8s \u00E9lev\u00E9s"),
                                React.createElement("div", { style: { fontSize: 11, color: "#555", marginBottom: 8 } },
                                    foldables.map(p => p.ref).join(" · "),
                                    " (",
                                    foldables.map(p => `${p.txRet}%`).join(", "),
                                    "). \u00C0 v\u00E9rifier avant vente : charni\u00E8re + pli d'\u00E9cran.")),
                            apple && samsung && React.createElement("div", { style: { fontSize: 11, color: "#555" } },
                                "\uD83C\uDFF7\uFE0F ",
                                React.createElement("b", null, "Samsung"),
                                " : ",
                                samsung.txRet,
                                "% de retour vs ",
                                React.createElement("b", null, "Apple"),
                                " ",
                                apple.txRet,
                                "% \u00B7 \u00E9cart significatif (",
                                samsung.ventes,
                                " et ",
                                apple.ventes,
                                " ventes). \u00C0 creuser c\u00F4t\u00E9 contr\u00F4le qualit\u00E9 Samsung."));
                    })(),
                    STOCK.filter(p => p.note).length > 0 && React.createElement(Card, { style: { marginTop: 14, borderLeft: "5px solid #D97706" } },
                        React.createElement(SectionTitle, { color: "#D97706" }, "\uD83D\uDD0D Alertes qualit\u00E9 sur le stock actuel \u00B7 risque de retour"),
                        React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 12 } }, "Remarques r\u00E9elles relev\u00E9es sur des articles en stock (\u00E9tat, commentaire client, code\u2026). \u00C0 traiter avant mise en vente pour limiter les retours \u00E0 venir."),
                        React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 8 } }, STOCK.filter(p => p.note).map((p, i) => React.createElement("div", { key: i, style: { background: p.venduLe ? "#F3F4F6" : "#FFFBEB", borderRadius: 10, padding: "11px 14px", borderLeft: `3px solid ${p.venduLe ? "#6B7280" : "#D97706"}` } },
                            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, marginBottom: 5, flexWrap: "wrap" } },
                                React.createElement(SkuBadge, { sku: p.sku, size: 10 }),
                                React.createElement("span", { style: { fontWeight: 800, fontSize: 12 } }, p.ref),
                                React.createElement("span", { style: { fontSize: 10, color: "#888" } },
                                    "Achet\u00E9 le ",
                                    p.dateAchat),
                                p.venduLe && React.createElement("span", { style: { background: "#DC2626", color: WHITE, borderRadius: 6, padding: "1px 7px", fontSize: 10, fontWeight: 900 } },
                                    "VENDU LE ",
                                    p.venduLe)),
                            React.createElement("div", { style: { fontSize: 11, color: p.venduLe ? "#6B7280" : "#A16207", fontWeight: 600 } }, p.note),
                            p.venduLe && React.createElement("div", { style: { fontSize: 10, color: "#6B7280", marginTop: 4 } }, "\u2139\uFE0F Vendu (vraie transaction de caisse) apr\u00E8s la photo de stock du 06/07 \u00B7 ne plus proposer cette unit\u00E9, la remarque concerne le t\u00E9l\u00E9phone d\u00E9j\u00E0 en caisse.")))))),
                tab === "plateformes" && React.createElement("div", null,
                    React.createElement(Card, { style: { marginBottom: 14 } },
                        React.createElement(SectionTitle, null, "\uD83D\uDD17 Recherche multi-plateformes \u00B7 Zone Orange 84100 / 30km"),
                        React.createElement("div", { style: { fontSize: 12, color: "#888", marginBottom: 14 } },
                            "LBC est automatiquement filtr\u00E9 sur ",
                            React.createElement("b", null, "Orange 84100"),
                            " dans un rayon de ",
                            React.createElement("b", null, "30km"),
                            ". Appuie sur Entr\u00E9e ou \"Tout ouvrir\" pour lancer."),
                        React.createElement("div", { style: { display: "flex", gap: 10, marginBottom: 14 } },
                            React.createElement("input", { id: "si", placeholder: "EX: IPHONE 13 128GO NOIR\u2026", style: { flex: 1, border: "1.5px solid #E5E7EB", borderRadius: 10, padding: "11px 14px", fontSize: 14, outline: "none", textTransform: "uppercase", fontWeight: 600 }, onKeyDown: e => { if (e.key === "Enter") {
                                    const q = e.target.value;
                                    if (q)
                                        PLATFORMS.forEach(p => window.open(p.url(q), "_blank"));
                                } } }),
                            React.createElement("button", { onClick: () => { const q = document.getElementById("si").value; if (q)
                                    PLATFORMS.forEach(p => window.open(p.url(q), "_blank")); }, style: { background: RED, color: WHITE, border: "none", borderRadius: 10, padding: "11px 20px", fontWeight: 800, fontSize: 13, cursor: "pointer" } }, "Tout ouvrir")),
                        React.createElement("div", { className: "grid-2", style: {} }, PLATFORMS.map(p => React.createElement("div", { key: p.id, style: { background: p.color, borderRadius: 12, padding: "14px 18px", color: WHITE, display: "flex", justifyContent: "space-between", alignItems: "center" } },
                            React.createElement("div", null,
                                React.createElement("div", { style: { fontWeight: 800, fontSize: 15 } }, p.label),
                                p.note && React.createElement("div", { style: { fontSize: 11, opacity: .8, marginTop: 2 } },
                                    "\uD83D\uDCCD ",
                                    p.note)),
                            React.createElement("button", { onClick: () => { const q = document.getElementById("si").value || "téléphone"; window.open(p.url(q), "_blank"); }, style: { background: "rgba(255,255,255,0.22)", color: WHITE, border: "1px solid rgba(255,255,255,0.4)", borderRadius: 8, padding: "7px 16px", fontSize: 12, fontWeight: 700, cursor: "pointer" } }, "Ouvrir \u2192"))))),
                    React.createElement(Card, { style: { borderLeft: `4px solid #EF4444` } },
                        React.createElement(SectionTitle, { color: "#DC2626" },
                            "\u26A0\uFE0F GRADE D \u00B7 Articles \u00E0 reconditionner (",
                            STOCK.filter(p => p.grade === "D").length,
                            " articles)"),
                        React.createElement("div", { style: { fontSize: 12, color: "#888", marginBottom: 12 } }, "Ces articles n\u00E9cessitent une intervention avant mise en vente. V\u00E9rifier les prix du march\u00E9 :"),
                        React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 8 } }, STOCK.filter(p => p.grade === "D").map((p, i) => React.createElement("div", { key: i, style: { background: "#FEF2F2", borderRadius: 10, padding: "11px 14px", borderLeft: "3px solid #EF4444" } },
                            React.createElement("div", { style: { fontWeight: 800, fontSize: 12, marginBottom: 6, letterSpacing: "0.2px" } }, p.ref),
                            React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: 8 } },
                                React.createElement(BrandBadge, { brand: p.brand }),
                                React.createElement(GradePill, { grade: "D" })),
                            React.createElement(PlatformLinks, { query: p.ref, mini: true })))))),
                tab === "rayon" && React.createElement("div", null,
                    React.createElement(InfoBox, { icon: "\uD83D\uDCD0", short: React.createElement(React.Fragment, null,
                            React.createElement("b", null, "R\u00E8gle TLCE"),
                            " : 15j anticipation \u00B7 30j acc\u00E9l\u00E9ration \u00B7 60j alerte (vieux stock)"), full: React.createElement(React.Fragment, null,
                            "Seuils donn\u00E9s par le manager, appliqu\u00E9s sur la date d'achat de chaque article : au-del\u00E0 de ",
                            React.createElement("b", null, "15 jours"),
                            " \u2192 c\u00F4te anticipation (v\u00E9rifier prix/nettoyer/refaire l'\u00E9tiquette) \u00B7 au-del\u00E0 de ",
                            React.createElement("b", null, "30 jours"),
                            " \u2192 c\u00F4te acc\u00E9l\u00E9ration (baisser le prix) \u00B7 au-del\u00E0 de ",
                            React.createElement("b", null, "60 jours"),
                            " \u2192 c\u00F4te alerte (vieux stock, action urgente).") }),
                    React.createElement("div", { className: "grid-5", style: { marginBottom: 16 } },
                        React.createElement("div", { style: { background: "#FEF2F2", borderRadius: 14, padding: 18, borderTop: "4px solid #EF4444", border: "1px solid #FECACA" } },
                            React.createElement("div", { style: { fontSize: 28, marginBottom: 4 } }, "\uD83D\uDD34"),
                            React.createElement("div", { style: { fontSize: 32, fontWeight: 900, color: "#DC2626", lineHeight: 1 } }, AGE_VIEUX),
                            React.createElement("div", { style: { fontWeight: 700, marginTop: 3 } }, "VIEUX STOCK"),
                            React.createElement("div", { style: { fontSize: 11, color: "#888", marginTop: 2 } }, "C\u00F4te alerte \u00B7 \u2265 60 jours \u00B7 baisser le prix fortement")),
                        React.createElement("div", { style: { background: "#FFFBEB", borderRadius: 14, padding: 18, borderTop: "4px solid #F59E0B", border: "1px solid #FDE68A" } },
                            React.createElement("div", { style: { fontSize: 28, marginBottom: 4 } }, "\uD83D\uDFE1"),
                            React.createElement("div", { style: { fontSize: 32, fontWeight: 900, color: "#D97706", lineHeight: 1 } }, AGE_BAISSE),
                            React.createElement("div", { style: { fontWeight: 700, marginTop: 3 } }, "ACC\u00C9L\u00C9RATION"),
                            React.createElement("div", { style: { fontSize: 11, color: "#888", marginTop: 2 } }, "C\u00F4te acc\u00E9l\u00E9ration \u00B7 30 \u00E0 59 jours \u00B7 baisser le prix")),
                        React.createElement("div", { style: { background: "#EFF6FF", borderRadius: 14, padding: 18, borderTop: "4px solid #2563EB", border: "1px solid #BFDBFE" } },
                            React.createElement("div", { style: { fontSize: 28, marginBottom: 4 } }, "\uD83D\uDD35"),
                            React.createElement("div", { style: { fontSize: 32, fontWeight: 900, color: "#2563EB", lineHeight: 1 } }, AGE_ANTICIPATION),
                            React.createElement("div", { style: { fontWeight: 700, marginTop: 3 } }, "ANTICIPATION"),
                            React.createElement("div", { style: { fontSize: 11, color: "#888", marginTop: 2 } }, "C\u00F4te anticipation \u00B7 15 \u00E0 29 jours \u00B7 v\u00E9rifier/pr\u00E9parer")),
                        React.createElement("div", { style: { background: "#ECFDF5", borderRadius: 14, padding: 18, borderTop: "4px solid #10B981", border: "1px solid #BBF7D0" } },
                            React.createElement("div", { style: { fontSize: 28, marginBottom: 4 } }, "\uD83D\uDFE2"),
                            React.createElement("div", { style: { fontSize: 32, fontWeight: 900, color: "#059669", lineHeight: 1 } }, AGE_OK),
                            React.createElement("div", { style: { fontWeight: 700, marginTop: 3 } }, "FRAIS"),
                            React.createElement("div", { style: { fontSize: 11, color: "#888", marginTop: 2 } }, "Moins de 15 jours \u00B7 prix maintenu")),
                        React.createElement(Card, null,
                            React.createElement("div", { style: { fontSize: 22, marginBottom: 4 } }, "\uD83D\uDCC5"),
                            React.createElement("div", { style: { fontSize: 28, fontWeight: 900, color: RED, lineHeight: 1 } },
                                AGE_MOY,
                                " jours"),
                            React.createElement("div", { style: { fontWeight: 700, marginTop: 3 } }, "Dur\u00E9e moyenne en rayon"),
                            React.createElement("div", { style: { fontSize: 11, color: "#888", marginTop: 2 } },
                                "Max : ",
                                AGE_MAX,
                                " jours \u00B7 Calcul\u00E9 en direct, \u00E0 jour aujourd'hui"))),
                    React.createElement("div", { style: { background: "#FEF2F2", border: "1.5px solid #FECACA", borderRadius: 12, padding: "12px 16px", marginBottom: 14, fontSize: 12, color: "#DC2626", fontWeight: 600, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" } },
                        React.createElement("span", { style: { flex: 1, minWidth: 220 } },
                            "\uD83D\uDEA8 ",
                            React.createElement("b", null,
                                AGE_VIEUX,
                                " en alerte (\u226560j)"),
                            " + ",
                            React.createElement("b", null,
                                AGE_BAISSE,
                                " en acc\u00E9l\u00E9ration (30-59j)"),
                            " \u00B7 ",
                            pctSafe(AGE_VIEUX + AGE_BAISSE, STOCK_EN_RAYON.length),
                            "% du stock \u00E0 traiter en priorit\u00E9."),
                        React.createElement("button", { onClick: () => imprimerListeLiquidation(STOCK_EN_RAYON.filter(p => p.statut === "VIEUX" || p.statut === "BAISSE").sort((a, b) => b.jours - a.jours), "Liste de liquidation · vieux stock"), style: { background: RED, color: WHITE, border: "none", borderRadius: 8, padding: "9px 16px", fontWeight: 800, fontSize: 12, cursor: "pointer", whiteSpace: "nowrap" } }, "\uD83D\uDDA8\uFE0F Imprimer la liste de liquidation")),
                    (AGE_VIEUX + AGE_BAISSE) > 0 && React.createElement("div", { style: { background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 12, padding: "12px 16px", marginBottom: 14, fontSize: 12, color: "#555" } },
                        "\uD83D\uDCA1 ",
                        React.createElement("b", null, "Prix sugg\u00E9r\u00E9"),
                        " : -20% (alerte), -10% (acc\u00E9l\u00E9ration) \u2192 ",
                        React.createElement("b", { style: { color: RED } },
                            "-",
                            Math.round(STOCK_EN_RAYON.filter(p => p.statut === "VIEUX" || p.statut === "BAISSE").reduce((s, p) => s + (p.prixVente - prixSuggere(p)), 0)).toLocaleString("fr-FR"),
                            "\u20AC"),
                        " au total sur ces ",
                        AGE_VIEUX + AGE_BAISSE,
                        " articles (d\u00E9tail + bouton \"Baisse appliqu\u00E9e\" dans les tableaux ci-dessous).",
                        Object.keys(baisses).length > 0 && React.createElement("span", null,
                            " \u00B7 ",
                            React.createElement("b", { style: { color: "#059669" } },
                                Object.keys(baisses).length,
                                " d\u00E9j\u00E0 baiss\u00E9(s)"))),
                    Object.keys(VENTES_APRES_PHOTO).length > 0 && React.createElement("div", { style: { background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 12, padding: "12px 16px", marginBottom: 14, fontSize: 12, color: "#166534" } },
                        "\u2139\uFE0F ",
                        React.createElement("b", null,
                            Object.keys(VENTES_APRES_PHOTO).length,
                            " article(s) d\u00E9j\u00E0 vendu(s)"),
                        " exclu(s) de ces stats (vendus juste apr\u00E8s la photo de stock du 06/07). D\u00E9tail en bas de l'onglet \"Retours\"."),
                    React.createElement(Card, { style: { marginTop: 14, marginBottom: 14, borderLeft: "5px solid #0891B2" } },
                        React.createElement(SectionTitle, { color: "#0891B2" },
                            "\uD83C\uDFAF Acc\u00E9l\u00E9ration prix \u00B7 suivi officiel (",
                            ACCELERATION_DATA.length,
                            " articles suivis)"),
                        React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 12 } }, "Contrairement aux cartes ci-dessus (calcul\u00E9es sur l'anciennet\u00E9), ce suivi vient directement du document \"Acc\u00E9l\u00E9ration\" : il distingue les articles dont le prix a d\u00E9j\u00E0 \u00E9t\u00E9 baiss\u00E9 de ceux qui restent \u00E0 traiter, m\u00EAme si les deux peuvent appara\u00EEtre aussi en \"vieux stock\" par anciennet\u00E9."),
                        React.createElement("div", { className: "grid-2", style: { marginBottom: 14 } },
                            React.createElement("div", { style: { background: "#ECFDF5", borderRadius: 10, padding: "12px 14px", textAlign: "center" } },
                                React.createElement("div", { style: { fontWeight: 900, fontSize: 24, color: "#059669", lineHeight: 1 } }, ACCELERATION_DEJA.length),
                                React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "#666", marginTop: 4 } }, "D\u00E9j\u00E0 acc\u00E9l\u00E9r\u00E9 (prix d\u00E9j\u00E0 baiss\u00E9)")),
                            React.createElement("div", { style: { background: "#FFFBEB", borderRadius: 10, padding: "12px 14px", textAlign: "center" } },
                                React.createElement("div", { style: { fontWeight: 900, fontSize: 24, color: "#D97706", lineHeight: 1 } }, ACCELERATION_A_FAIRE.length),
                                React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "#666", marginTop: 4 } }, "Encore \u00E0 acc\u00E9l\u00E9rer"))),
                        ACCELERATION_A_FAIRE.length > 0 && React.createElement(React.Fragment, null,
                            React.createElement("div", { style: { fontWeight: 800, fontSize: 12, marginBottom: 8, color: "#D97706" } },
                                "\uD83D\uDFE1 \u00C0 acc\u00E9l\u00E9rer (",
                                ACCELERATION_A_FAIRE.length,
                                ")"),
                            React.createElement("div", { style: { overflowX: "auto", marginBottom: 16 } },
                                React.createElement("table", { style: { width: "100%", borderCollapse: "collapse" } },
                                    React.createElement("thead", null,
                                        React.createElement("tr", { style: { background: "#D97706" } }, ["RÉFÉRENCE", "GRADE", "JOURS", "PRIX ACTUEL", "EASYPRICE SUGGÉRÉ"].map(h => React.createElement("th", { key: h, style: { padding: "7px 10px", textAlign: "left", fontSize: 10, color: WHITE, fontWeight: 800, textTransform: "uppercase", whiteSpace: "nowrap" } }, h)))),
                                    React.createElement("tbody", null, ACCELERATION_A_FAIRE.slice().sort((a, b) => b.joursAchat - a.joursAchat).map((a, i) => React.createElement("tr", { key: a.gc, className: "ec-row-hover", style: { background: i % 2 === 0 ? "#FFFBEB" : WHITE, borderBottom: "1px solid #F5F5F5" } },
                                        React.createElement("td", { style: { padding: "8px 10px", fontWeight: 600, fontSize: 12 } }, a.ref),
                                        React.createElement("td", { style: { padding: "8px 10px" } },
                                            React.createElement(GradePill, { grade: a.grade })),
                                        React.createElement("td", { style: { padding: "8px 10px", fontSize: 12, color: "#888" } },
                                            a.joursAchat,
                                            "j"),
                                        React.createElement("td", { style: { padding: "8px 10px", fontSize: 12 } },
                                            a.pvAvant,
                                            "\u20AC"),
                                        React.createElement("td", { style: { padding: "8px 10px", fontWeight: 800, color: a.easyprice ? RED : "#ccc" } }, a.easyprice ? `${a.easyprice}€` : "—"))))))),
                        ACCELERATION_DEJA.length > 0 && React.createElement(React.Fragment, null,
                            React.createElement("div", { style: { fontWeight: 800, fontSize: 12, marginBottom: 8, color: "#059669" } },
                                "\u2705 D\u00E9j\u00E0 acc\u00E9l\u00E9r\u00E9 (",
                                ACCELERATION_DEJA.length,
                                ") \u00B7 pour information, aucune action requise"),
                            React.createElement("div", { style: { overflowX: "auto" } },
                                React.createElement("table", { style: { width: "100%", borderCollapse: "collapse" } },
                                    React.createElement("thead", null,
                                        React.createElement("tr", { style: { background: "#059669" } }, ["RÉFÉRENCE", "GRADE", "JOURS", "PRIX AVANT", "PRIX APRÈS BAISSE"].map(h => React.createElement("th", { key: h, style: { padding: "7px 10px", textAlign: "left", fontSize: 10, color: WHITE, fontWeight: 800, textTransform: "uppercase", whiteSpace: "nowrap" } }, h)))),
                                    React.createElement("tbody", null, ACCELERATION_DEJA.slice().sort((a, b) => b.joursAchat - a.joursAchat).map((a, i) => React.createElement("tr", { key: a.gc, className: "ec-row-hover", style: { background: i % 2 === 0 ? "#ECFDF5" : WHITE, borderBottom: "1px solid #F5F5F5" } },
                                        React.createElement("td", { style: { padding: "8px 10px", fontWeight: 600, fontSize: 12 } }, a.ref),
                                        React.createElement("td", { style: { padding: "8px 10px" } },
                                            React.createElement(GradePill, { grade: a.grade })),
                                        React.createElement("td", { style: { padding: "8px 10px", fontSize: 12, color: "#888" } },
                                            a.joursAchat,
                                            "j"),
                                        React.createElement("td", { style: { padding: "8px 10px", fontSize: 12, color: "#aaa", textDecoration: "line-through" } },
                                            a.pvAvant,
                                            "\u20AC"),
                                        React.createElement("td", { style: { padding: "8px 10px", fontWeight: 800, color: "#059669" } },
                                            a.pvModifie,
                                            "\u20AC")))))))),
                    React.createElement("div", { className: "grid-c2", style: { marginBottom: 14 } },
                        React.createElement(Card, null,
                            React.createElement(SectionTitle, null, "\uD83D\uDCCA R\u00E9partition par anciennet\u00E9 (r\u00E8gle TLCE)"),
                            React.createElement(ResponsiveContainer, { width: "100%", height: 200 },
                                React.createElement(PieChart, null,
                                    React.createElement(Pie, { data: [{ name: "Alerte (≥60j)", value: AGE_VIEUX, color: "#EF4444", percent: AGE_VIEUX / STOCK_EN_RAYON.length }, { name: "Accélération (30-59j)", value: AGE_BAISSE, color: "#F59E0B", percent: AGE_BAISSE / STOCK_EN_RAYON.length }, { name: "Anticipation (15-29j)", value: AGE_ANTICIPATION, color: "#2563EB", percent: AGE_ANTICIPATION / STOCK_EN_RAYON.length }, { name: "OK (<15j)", value: AGE_OK, color: "#10B981", percent: AGE_OK / STOCK_EN_RAYON.length }], cx: "50%", cy: "50%", innerRadius: 50, outerRadius: 78, paddingAngle: 3, dataKey: "value" }, [{ color: "#EF4444" }, { color: "#F59E0B" }, { color: "#2563EB" }, { color: "#10B981" }].map((e, i) => React.createElement(Cell, { key: i, fill: e.color }))),
                                    React.createElement(Tooltip, { content: React.createElement(PieTooltip, null) }))),
                            React.createElement("div", { style: { display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" } }, [{ l: "Alerte ≥60j", n: AGE_VIEUX, c: "#EF4444" }, { l: "Accélération 30-59j", n: AGE_BAISSE, c: "#F59E0B" }, { l: "Anticipation 15-29j", n: AGE_ANTICIPATION, c: "#2563EB" }, { l: "OK <15j", n: AGE_OK, c: "#10B981" }].map(e => React.createElement("span", { key: e.l, style: { display: "flex", alignItems: "center", gap: 5, fontSize: 12, fontWeight: 700 } },
                                React.createElement("span", { style: { width: 10, height: 10, borderRadius: "50%", background: e.c } }),
                                e.l,
                                " : ",
                                e.n)))),
                        React.createElement(Card, null,
                            React.createElement(SectionTitle, null, "\uD83C\uDFF7\uFE0F Stock en c\u00F4te alerte par marque (\u226560j)"),
                            React.createElement(ResponsiveContainer, { width: "100%", height: 200 },
                                React.createElement(BarChart, { data: Object.entries(STOCK_EN_RAYON.filter(p => p.statut === "VIEUX").reduce((a, p) => { a[p.brand] = (a[p.brand] || 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]).map(([brand, n]) => ({ brand, n })), layout: "vertical" },
                                    React.createElement(XAxis, { type: "number", tick: { fontSize: 10 } }),
                                    React.createElement(YAxis, { type: "category", dataKey: "brand", tick: { fontSize: 11 }, width: 65 }),
                                    React.createElement(Tooltip, { formatter: v => [v, "Articles côte alerte"] }),
                                    React.createElement(Bar, { dataKey: "n", radius: [0, 4, 4, 0] }, Object.entries(STOCK_EN_RAYON.filter(p => p.statut === "VIEUX").reduce((a, p) => { a[p.brand] = (a[p.brand] || 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]).map(([b], i) => React.createElement(Cell, { key: i, fill: BRAND_C[b] || "#888" }))))))),
                    (() => {
                        const ROWBG = { VIEUX: "#FEF2F2", BAISSE: "#FFFBEB", ANTICIPATION: "#EFF6FF" };
                        const rows = STOCK_EN_RAYON.filter(p => p.statut === "VIEUX" || p.statut === "BAISSE" || p.statut === "ANTICIPATION");
                        return React.createElement(Card, { style: { marginBottom: 14, borderLeft: "5px solid " + RED } },
                            React.createElement("div", { style: { fontWeight: 800, fontSize: 14, marginBottom: 4 } },
                                "\uD83D\uDCCB Stock \u00E0 traiter par anciennet\u00E9 (",
                                rows.length,
                                ")"),
                            React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 12 } }, "\uD83D\uDCA1 \uD83D\uDD34 \u226560j : r\u00E9duire le prix imm\u00E9diatement et relancer sur LBC/FB \u00B7 \uD83D\uDFE1 30-59j : baisser le prix pour acc\u00E9l\u00E9rer la vente \u00B7 \uD83D\uDD35 15-29j : v\u00E9rifier le prix du neuf, nettoyer, refaire l'\u00E9tiquette (pas encore de baisse)"),
                            React.createElement("div", { style: { overflowX: "auto" } },
                                React.createElement("table", { style: { width: "100%", borderCollapse: "collapse" } },
                                    React.createElement("thead", null,
                                        React.createElement("tr", { style: { background: RED } },
                                            React.createElement("th", { style: { padding: "8px 12px", textAlign: "left", fontSize: 10, color: WHITE, fontWeight: 800, textTransform: "uppercase", whiteSpace: "nowrap" } }, "SKU"),
                                            React.createElement(ThSort, { label: "R\u00C9F\u00C9RENCE", sortKey: "ref", sort: sortRayon, onSort: onSortRayon }),
                                            React.createElement(ThSort, { label: "MARQUE", sortKey: "brand", sort: sortRayon, onSort: onSortRayon }),
                                            React.createElement(ThSort, { label: "GRADE", sortKey: "grade", sort: sortRayon, onSort: onSortRayon }),
                                            React.createElement(ThSort, { label: "DATE ACHAT", sortKey: "dateAchat", sort: sortRayon, onSort: onSortRayon }),
                                            React.createElement(ThSort, { label: "JOURS EN RAYON", sortKey: "jours", sort: sortRayon, onSort: onSortRayon }),
                                            React.createElement(ThSort, { label: "PRIX ACTUEL", sortKey: "prixVente", sort: sortRayon, onSort: onSortRayon }),
                                            React.createElement("th", { style: { padding: "8px 12px", textAlign: "left", fontSize: 10, color: WHITE, fontWeight: 800, textTransform: "uppercase", whiteSpace: "nowrap" } }, "PRIX SUGG\u00C9R\u00C9"),
                                            React.createElement("th", { style: { padding: "8px 12px", textAlign: "left", fontSize: 10, color: WHITE, fontWeight: 800, textTransform: "uppercase", whiteSpace: "nowrap" } }, "RECHERCHER"),
                                            React.createElement("th", { style: { padding: "8px 12px", textAlign: "left", fontSize: 10, color: WHITE, fontWeight: 800, textTransform: "uppercase", whiteSpace: "nowrap" } }, "ACTION"))),
                                    React.createElement("tbody", null,
                                        sortRows(rows, sortRayon.key, sortRayon.dir).map((p, i) => {
                                            const ps = prixSuggere(p);
                                            const b = baisses[p.gc];
                                            return React.createElement("tr", { key: i, className: "ec-row-hover", style: { background: ROWBG[p.statut], borderBottom: "1px solid #F5F5F5" } },
                                                React.createElement("td", { style: { padding: "9px 12px" } },
                                                    React.createElement(SkuBadge, { sku: p.sku, size: 10 })),
                                                React.createElement("td", { style: { padding: "9px 12px", fontWeight: 700, fontSize: 12 } }, p.ref),
                                                React.createElement("td", { style: { padding: "9px 12px" } },
                                                    React.createElement(BrandBadge, { brand: p.brand })),
                                                React.createElement("td", { style: { padding: "9px 12px" } },
                                                    React.createElement(GradePill, { grade: p.grade })),
                                                React.createElement("td", { style: { padding: "9px 12px", fontSize: 12, color: "#888", whiteSpace: "nowrap" } }, p.dateAchat),
                                                React.createElement("td", { style: { padding: "9px 12px" } },
                                                    React.createElement(AgeBadge, { jours: p.jours, statut: p.statut })),
                                                React.createElement("td", { style: { padding: "9px 12px", fontSize: 12, color: ps < p.prixVente ? "#aaa" : "#1A1A1A", textDecoration: ps < p.prixVente ? "line-through" : "none" } },
                                                    p.prixVente,
                                                    "\u20AC"),
                                                React.createElement("td", { style: { padding: "9px 12px", fontWeight: 800, color: ps < p.prixVente ? RED : "#888" } },
                                                    ps,
                                                    "\u20AC"),
                                                React.createElement("td", { style: { padding: "9px 12px" } },
                                                    React.createElement(PlatformLinks, { query: p.ref, mini: true })),
                                                React.createElement("td", { style: { padding: "9px 12px", whiteSpace: "nowrap" } }, p.statut === "ANTICIPATION" ? React.createElement("span", { style: { fontSize: 11, color: "#ccc" } }, "\u2014") : (b
                                                    ? React.createElement("span", { style: { fontSize: 10, color: "#059669", fontWeight: 700 } },
                                                        "\u2713 Baiss\u00E9 le ",
                                                        b.date,
                                                        " \u2192 ",
                                                        b.nouveauPrix,
                                                        "\u20AC ",
                                                        React.createElement("button", { onClick: () => annulerBaisse(p.gc), style: { background: "none", border: "none", color: "#888", textDecoration: "underline", cursor: "pointer", fontSize: 10, marginLeft: 2 } }, "annuler"))
                                                    : React.createElement("button", { onClick: () => appliquerBaisse(p.gc, p.prixVente, ps), style: { background: "#ECFDF5", color: "#059669", border: "1px solid #BBF7D0", borderRadius: 6, padding: "5px 9px", fontSize: 10, fontWeight: 800, cursor: "pointer", whiteSpace: "nowrap" } }, "\u2705 Baisse appliqu\u00E9e"))));
                                        }),
                                        rows.length === 0 && React.createElement("tr", null,
                                            React.createElement("td", { colSpan: 10, style: { padding: "16px", textAlign: "center", color: "#ccc" } }, "Aucun article dans cette cat\u00E9gorie"))))));
                    })()),
                tab === "score" && (() => {
                    var _a, _b, _c, _d;
                    const sorted = [...STOCK].sort((a, b) => b.score - a.score);
                    const top = sorted.slice(0, 10);
                    const bottom = sorted.slice(-10).reverse();
                    const avg = (STOCK.reduce((s, p) => s + p.score, 0) / STOCK.length).toFixed(1);
                    const scoreColor = s => s >= 8 ? "#059669" : s >= 6 ? "#D97706" : s >= 4 ? "#E8001C" : "#7F1D1D";
                    const scoreBg = s => s >= 8 ? "#ECFDF5" : s >= 6 ? "#FFFBEB" : s >= 4 ? "#FEF2F2" : "#FDF2F8";
                    const scoreLabel = s => s >= 8 ? "🏆 EXCELLENT" : s >= 6 ? "✅ BON" : s >= 4 ? "⚠️ MOYEN" : "🔴 FAIBLE";
                    return React.createElement("div", null,
                        React.createElement(InfoBox, { icon: "\uD83D\uDCD0", short: React.createElement(React.Fragment, null,
                                React.createElement("b", null, "Score sur 10"),
                                " : plus c'est haut, plus l'article est rentable"), full: React.createElement(React.Fragment, null, "Calcul : Marge % (\u00D72) + Marge \u20AC (\u00D71.5) + \u00C2ge en rayon invers\u00E9 (\u00D72) + Grade (\u00D72) + Taux retour invers\u00E9 (\u00D71.5) \u00B7 normalis\u00E9 sur 10.") }),
                        React.createElement("div", { className: "grid-4", style: { marginBottom: 16 } }, [
                            { icon: "🏆", label: "Score moyen", value: avg, sub: "Sur l'ensemble du stock", color: "#059669" },
                            { icon: "⬆️", label: "Meilleur score", value: (_a = sorted[0]) === null || _a === void 0 ? void 0 : _a.score, sub: (_b = sorted[0]) === null || _b === void 0 ? void 0 : _b.ref.split(" ").slice(0, 3).join(" "), color: "#059669" },
                            { icon: "⬇️", label: "Score le + faible", value: (_c = sorted[sorted.length - 1]) === null || _c === void 0 ? void 0 : _c.score, sub: (_d = sorted[sorted.length - 1]) === null || _d === void 0 ? void 0 : _d.ref.split(" ").slice(0, 3).join(" "), color: RED },
                            { icon: "📦", label: "Score ≥ 8 (excellent)", value: STOCK.filter(p => p.score >= 8).length, sub: "Articles à valoriser en vitrine", color: "#2563EB" },
                        ].map(k => React.createElement(Card, { key: k.label, style: { display: "flex", gap: 12, alignItems: "center" } },
                            React.createElement("div", { style: { fontSize: 24, background: "#F5F5F5", borderRadius: 10, width: 46, height: 46, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } }, k.icon),
                            React.createElement("div", null,
                                React.createElement("div", { style: { fontSize: 22, fontWeight: 900, color: k.color, lineHeight: 1 } }, k.value),
                                React.createElement("div", { style: { fontSize: 11, fontWeight: 700, marginTop: 2 } }, k.label),
                                React.createElement("div", { style: { fontSize: 10, color: "#888", marginTop: 1 } }, k.sub))))),
                        React.createElement("div", { className: "grid-c2", style: { marginBottom: 14 } },
                            React.createElement(Card, null,
                                React.createElement(SectionTitle, null, "\uD83D\uDCCA Distribution des scores"),
                                React.createElement(ResponsiveContainer, { width: "100%", height: 200 },
                                    React.createElement(BarChart, { data: [
                                            { range: "1-3", n: STOCK.filter(p => p.score < 4).length, color: "#7F1D1D" },
                                            { range: "4-5", n: STOCK.filter(p => p.score >= 4 && p.score < 6).length, color: RED },
                                            { range: "6-7", n: STOCK.filter(p => p.score >= 6 && p.score < 8).length, color: "#D97706" },
                                            { range: "8-9", n: STOCK.filter(p => p.score >= 8 && p.score < 9.5).length, color: "#059669" },
                                            { range: "9-10", n: STOCK.filter(p => p.score >= 9.5).length, color: "#065F46" },
                                        ] },
                                        React.createElement(XAxis, { dataKey: "range", tick: { fontSize: 11 } }),
                                        React.createElement(YAxis, { tick: { fontSize: 10 } }),
                                        React.createElement(Tooltip, { formatter: v => [v, "Articles"] }),
                                        React.createElement(Bar, { dataKey: "n", radius: [4, 4, 0, 0] }, [{ color: "#7F1D1D" }, { color: RED }, { color: "#D97706" }, { color: "#059669" }, { color: "#065F46" }].map((e, i) => React.createElement(Cell, { key: i, fill: e.color })))))),
                            React.createElement(Card, null,
                                React.createElement(SectionTitle, null, "\uD83C\uDFF7\uFE0F Score moyen par marque"),
                                React.createElement(ResponsiveContainer, { width: "100%", height: 200 },
                                    React.createElement(BarChart, { data: Object.entries(STOCK.reduce((a, p) => { if (!a[p.brand])
                                            a[p.brand] = { sum: 0, n: 0 }; a[p.brand].sum += p.score; a[p.brand].n++; return a; }, {})).map(([brand, v]) => ({ brand, avg: parseFloat((v.sum / v.n).toFixed(1)) })).sort((a, b) => b.avg - a.avg), layout: "vertical" },
                                        React.createElement(XAxis, { type: "number", domain: [0, 10], tick: { fontSize: 10 } }),
                                        React.createElement(YAxis, { type: "category", dataKey: "brand", tick: { fontSize: 11 }, width: 70 }),
                                        React.createElement(Tooltip, { formatter: v => [v + "/10", "Score moyen"] }),
                                        React.createElement(Bar, { dataKey: "avg", radius: [0, 4, 4, 0] }, Object.entries(STOCK.reduce((a, p) => { if (!a[p.brand])
                                            a[p.brand] = { sum: 0, n: 0 }; a[p.brand].sum += p.score; a[p.brand].n++; return a; }, {})).sort((a, b) => (b[1].sum / b[1].n) - (a[1].sum / a[1].n)).map(([b], i) => React.createElement(Cell, { key: i, fill: BRAND_C[b] || CHART_COLORS[i] }))))))),
                        [
                            { title: "🏆 TOP 10 · Articles les plus rentables", items: top, accent: "#059669", bg: "#ECFDF5" },
                            { title: "⚠️ FLOP 10 · Articles à action prioritaire", items: bottom, accent: RED, bg: "#FEF2F2" },
                        ].map(section => React.createElement(Card, { key: section.title, style: { marginBottom: 14, borderLeft: `5px solid ${section.accent}` } },
                            React.createElement("div", { style: { fontWeight: 800, fontSize: 14, marginBottom: 14 } }, section.title),
                            React.createElement("div", { style: { overflowX: "auto" } },
                                React.createElement("table", { style: { width: "100%", borderCollapse: "collapse" } },
                                    React.createElement("thead", null,
                                        React.createElement("tr", { style: { background: section.accent } }, ["#", "RÉFÉRENCE", "SKU", "MARQUE", "GRADE", "ÂGE", "MARGE €", "MARGE %", "SCORE"].map(h => React.createElement("th", { key: h, style: { padding: "8px 12px", textAlign: "left", fontSize: 10, color: WHITE, fontWeight: 800, textTransform: "uppercase", whiteSpace: "nowrap" } }, h)))),
                                    React.createElement("tbody", null, section.items.map((p, i) => React.createElement("tr", { key: i, className: "ec-row-hover", style: { background: i % 2 === 0 ? section.bg : WHITE, borderBottom: "1px solid #F5F5F5" } },
                                        React.createElement("td", { style: { padding: "9px 12px", color: "#aaa", fontWeight: 700, fontSize: 12 } }, i + 1),
                                        React.createElement("td", { style: { padding: "9px 12px", fontWeight: 700, fontSize: 12 } }, p.ref),
                                        React.createElement("td", { style: { padding: "9px 12px", fontSize: 11, color: "#888", whiteSpace: "nowrap" } }, p.sku),
                                        React.createElement("td", { style: { padding: "9px 12px" } },
                                            React.createElement(BrandBadge, { brand: p.brand })),
                                        React.createElement("td", { style: { padding: "9px 12px" } },
                                            React.createElement(GradePill, { grade: p.grade })),
                                        React.createElement("td", { style: { padding: "9px 12px" } },
                                            React.createElement(AgeBadge, { jours: p.jours, statut: p.statut })),
                                        React.createElement("td", { style: { padding: "9px 12px", fontWeight: 700, color: "#059669" } }, p.margeEur ? `+${p.margeEur}€` : ""),
                                        React.createElement("td", { style: { padding: "9px 12px", fontWeight: 700, color: "#2563EB" } }, p.margePct ? `${p.margePct}%` : ""),
                                        React.createElement("td", { style: { padding: "9px 12px" } },
                                            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
                                                React.createElement("div", { style: { width: 36, height: 36, borderRadius: "50%", background: scoreBg(p.score), border: `2px solid ${scoreColor(p.score)}`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 13, color: scoreColor(p.score) } }, p.score),
                                                React.createElement("span", { style: { fontSize: 10, color: scoreColor(p.score), fontWeight: 700 } }, scoreLabel(p.score))))))))))),
                        React.createElement(Card, null,
                            React.createElement("div", { style: { fontWeight: 800, fontSize: 14, marginBottom: 12 } }, "\uD83D\uDCCB Tous les articles class\u00E9s par score"),
                            React.createElement("div", { style: { overflowX: "auto", maxHeight: 400, overflowY: "auto" } },
                                React.createElement("table", { style: { width: "100%", borderCollapse: "collapse" } },
                                    React.createElement("thead", { style: { position: "sticky", top: 0 } },
                                        React.createElement("tr", { style: { background: "#1A1A1A" } },
                                            React.createElement("th", { style: { padding: "8px 12px", textAlign: "left", fontSize: 10, color: WHITE, fontWeight: 800, textTransform: "uppercase", whiteSpace: "nowrap" } }, "#"),
                                            React.createElement(ThSort, { label: "R\u00C9F\u00C9RENCE", sortKey: "ref", sort: sortScoreFull, onSort: onSortScoreFull }),
                                            React.createElement(ThSort, { label: "SKU", sortKey: "sku", sort: sortScoreFull, onSort: onSortScoreFull }),
                                            React.createElement(ThSort, { label: "MARQUE", sortKey: "brand", sort: sortScoreFull, onSort: onSortScoreFull }),
                                            React.createElement(ThSort, { label: "GRADE", sortKey: "grade", sort: sortScoreFull, onSort: onSortScoreFull }),
                                            React.createElement(ThSort, { label: "\u00C2GE", sortKey: "jours", sort: sortScoreFull, onSort: onSortScoreFull }),
                                            React.createElement(ThSort, { label: "SCORE", sortKey: "score", sort: sortScoreFull, onSort: onSortScoreFull }),
                                            React.createElement("th", { style: { padding: "8px 12px", textAlign: "left", fontSize: 10, color: WHITE, fontWeight: 800, textTransform: "uppercase", whiteSpace: "nowrap" } }, "ACTION"))),
                                    React.createElement("tbody", null, sortRows(STOCK, sortScoreFull.key, sortScoreFull.dir).map((p, i) => React.createElement("tr", { key: i, className: "ec-row-hover", style: { background: i % 2 === 0 ? WHITE : "#FAFAFA", borderBottom: "1px solid #F5F5F5" } },
                                        React.createElement("td", { style: { padding: "8px 12px", color: "#aaa", fontSize: 11 } }, i + 1),
                                        React.createElement("td", { style: { padding: "8px 12px", fontWeight: 600, fontSize: 11 } }, p.ref),
                                        React.createElement("td", { style: { padding: "8px 12px", fontSize: 10, color: "#888", whiteSpace: "nowrap" } }, p.sku),
                                        React.createElement("td", { style: { padding: "8px 12px" } },
                                            React.createElement(BrandBadge, { brand: p.brand })),
                                        React.createElement("td", { style: { padding: "8px 12px" } },
                                            React.createElement(GradePill, { grade: p.grade })),
                                        React.createElement("td", { style: { padding: "8px 12px" } },
                                            React.createElement(AgeBadge, { jours: p.jours, statut: p.statut })),
                                        React.createElement("td", { style: { padding: "8px 12px" } },
                                            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6 } },
                                                React.createElement("div", { style: { width: 30, height: 30, borderRadius: "50%", background: scoreBg(p.score), border: `2px solid ${scoreColor(p.score)}`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 11, color: scoreColor(p.score) } }, p.score))),
                                        React.createElement("td", { style: { padding: "8px 12px", fontSize: 10, fontWeight: 700, color: scoreColor(p.score) } }, scoreLabel(p.score)))))))));
                })(),
                tab === "priorites" && (() => {
                    const nModelesP = new Set(FOURNISSEURS_COMPARATIF.map(p => p.brand + "|" + p.modele)).size;
                    const margesPositivesP = FOURNISSEURS_MEILLEURES_AFFAIRES.filter(d => d.margeEstimee > 0);
                    const margeMoyenneP = margesPositivesP.length ? Math.round(margesPositivesP.reduce((s, d) => s + d.margeEstimee, 0) / margesPositivesP.length) : 0;
                    const offresParSourceP = FOURNISSEURS_COMPARATIF.reduce((a, p) => { a[p.source] = (a[p.source] || 0) + p.nOffres; return a; }, {});
                    const offresTvaClassiqueP = FOURNISSEURS_COMPARATIF.filter(p => tvaCategorieFromGradeTva(p.gradeTva) === "TVA classique").reduce((s, p) => s + p.nOffres, 0);
                    const offresTvaMargeP = FOURNISSEURS_COMPARATIF.filter(p => tvaCategorieFromGradeTva(p.gradeTva) === "TVA marge").reduce((s, p) => s + p.nOffres, 0);
                    const topAffairesClassiqueP = FOURNISSEURS_AFFAIRES_CLASSIQUE.slice(0, 8);
                    const topAffairesMargeP = FOURNISSEURS_AFFAIRES_MARGE.slice(0, 8);
                    const topEcartsP = FOURNISSEURS_ECART_TVA.slice(0, 8);
                    const topGammeP = FOURNISSEURS_GAMME_MANQUANTE.slice(0, 8);
                    const meilleureSourceNomP = Object.entries(offresParSourceP).sort((a, b) => b[1] - a[1])[0];
                    const allerVers = (view) => { setTab("fournisseurs"); setFournView(view); };
                    return React.createElement("div", null,
                        React.createElement(InfoBox, { icon: "\uD83C\uDFAF", color: "#DC2626", bg: "#FEF2F2", border: "#FECACA", short: React.createElement(React.Fragment, null,
                                React.createElement("b", null, "Meilleures offres et priorit\u00E9s d'achat"),
                                " \u00B7 vue directe, sans naviguer dans l'onglet Fournisseurs"), full: React.createElement(React.Fragment, null, "R\u00E9unit ici les m\u00EAmes calculs que l'onglet Fournisseurs (aucun nouveau chiffre invent\u00E9) : meilleures affaires par grade quasi-neuf, s\u00E9par\u00E9es TVA classique / TVA sur marge (2 calculs ind\u00E9pendants, cf. explication du r\u00E9gime de la marge dans l'onglet Fournisseurs), gamme manquante la + demand\u00E9e par le r\u00E9seau et retrouv\u00E9e chez un fournisseur, et \u00E9carts de prix entre les 2 r\u00E9gimes de TVA. Pour le d\u00E9tail complet, filtrer par fournisseur ou voir tout le catalogue cibl\u00E9, direction l'onglet Fournisseurs.") }),
                        React.createElement("div", { className: "grid-4", style: { marginBottom: 16 } },
                            React.createElement(KPI, { small: true, icon: "\uD83D\uDCF1", label: "Mod\u00E8les compar\u00E9s", value: nModelesP, sub: "Nos mod\u00E8les \u00E0 forte rotation, avec correspondance fournisseur", color: "#0891B2" }),
                            React.createElement(KPI, { small: true, icon: "\uD83D\uDC8E", label: "Meilleures affaires", value: FOURNISSEURS_MEILLEURES_AFFAIRES.length, sub: `Marge moyenne estimée : ${margeMoyenneP}€`, color: "#059669" }),
                            React.createElement(KPI, { small: true, icon: "\uD83E\uDDE9", label: "Gamme manquante trouv\u00E9e", value: `${FOURNISSEURS_GAMME_MANQUANTE.length} / 77`, sub: "R\u00E9f\u00E9rences du r\u00E9seau retrouv\u00E9es chez un fournisseur", color: "#7C3AED" }),
                            React.createElement(KPI, { small: true, icon: "\uD83D\uDCD0", label: "\u00C9carts TVA calcul\u00E9s", value: FOURNISSEURS_ECART_TVA.length, sub: "Mod\u00E8les o\u00F9 les 2 r\u00E9gimes existent", color: "#D97706" })),
                        React.createElement(Card, { style: { borderLeft: "5px solid #FF6B35", marginBottom: 16 } },
                            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 4 } },
                                React.createElement(SectionTitle, { color: "#FF6B35" }, "\uD83D\uDD17 Annonces Leboncoin du jour \u00B7 Orange 84100 (~30km)"),
                                React.createElement("span", { style: { fontSize: 10.5, color: "#aaa" } }, LBC_DERNIERE_MAJ ? `Mise à jour : ${LBC_DERNIERE_MAJ}` : "Pas encore mise à jour")),
                            LBC_DEALS.length === 0
                                ? React.createElement("div", { style: { padding: "20px 0", textAlign: "center", color: "#ccc", fontSize: 12 } }, LBC_DERNIERE_MAJ ? "Aucune annonce retenue lors du dernier scan." : "1er scan automatique prévu demain matin 8h30.")
                                : React.createElement("div", { className: "grid-c2", style: { gap: 14 } }, ["gamme", "rotation"].map(cat => React.createElement("div", { key: cat },
                                    React.createElement("div", { style: { fontSize: 11, fontWeight: 800, color: cat === "gamme" ? "#7C3AED" : "#0891B2", textTransform: "uppercase", letterSpacing: "0.4px", marginBottom: 8 } }, cat === "gamme" ? "🧩 Gamme manquante" : "🔄 Nos modèles à forte rotation"),
                                    React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } },
                                        LBC_DEALS.filter(d => d.categorie === cat).map((d, i) => React.createElement("a", { key: i, href: d.url, target: "_blank", rel: "noreferrer", className: "ec-row-hover", style: { display: "block", padding: "9px 12px", borderRadius: 9, background: "#FFF7ED", borderLeft: "3px solid #FF6B35", textDecoration: "none", color: "inherit" } },
                                            React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 } },
                                                React.createElement("span", { style: { fontWeight: 800, fontSize: 12 } },
                                                    d.brand,
                                                    " ",
                                                    d.modele),
                                                React.createElement("span", { style: { fontWeight: 900, fontSize: 13, color: d.margeIndicative > 0 ? "#059669" : "#888", whiteSpace: "nowrap" } },
                                                    d.margeIndicative > 0 ? "+" : "",
                                                    d.margeIndicative,
                                                    "\u20AC")),
                                            React.createElement("div", { style: { fontSize: 10.5, color: "#888", marginTop: 4 } },
                                                d.prix,
                                                "\u20AC \u00B7 ",
                                                d.etat,
                                                " \u00B7 ",
                                                d.ville))),
                                        LBC_DEALS.filter(d => d.categorie === cat).length === 0 && React.createElement("div", { style: { fontSize: 11, color: "#ccc", padding: "8px 0" } }, "Aucune annonce retenue dans cette cat\u00E9gorie")))))),
                        React.createElement(Card, { style: { borderLeft: "5px solid #DC2626", marginBottom: 12 } },
                            React.createElement(SectionTitle, { color: "#DC2626" }, "\uD83E\uDDED En r\u00E9sum\u00E9"),
                            React.createElement("div", { style: { fontSize: 12.5, color: "#444", lineHeight: 1.7 } },
                                "Sur ",
                                nModelesP,
                                " de nos mod\u00E8les \u00E0 forte rotation, ",
                                FOURNISSEURS_COMPARATIF.length,
                                " offres ont \u00E9t\u00E9 retrouv\u00E9es chez ",
                                SOURCE_LABEL.DIPLI,
                                ", ",
                                SOURCE_LABEL.FOXWAY,
                                " et ",
                                SOURCE_LABEL.RECOMMERCE,
                                meilleureSourceNomP && React.createElement(React.Fragment, null,
                                    " \u2014 ",
                                    React.createElement("b", { style: { color: SOURCE_C[meilleureSourceNomP[0]] } }, SOURCE_LABEL[meilleureSourceNomP[0]]),
                                    " est celui qui couvre le plus d'offres (",
                                    meilleureSourceNomP[1],
                                    ")"),
                                ".",
                                " ",
                                React.createElement("b", null,
                                    offresTvaClassiqueP,
                                    " offres en TVA classique"),
                                " et ",
                                React.createElement("b", null,
                                    offresTvaMargeP,
                                    " en TVA sur marge"),
                                " \u2014 \u00E0 bien distinguer avant toute commande.",
                                " ",
                                React.createElement("b", null,
                                    FOURNISSEURS_MEILLEURES_AFFAIRES.length,
                                    " mod\u00E8les"),
                                " ressortent avec une bonne affaire en grade quasi-neuf, et ",
                                React.createElement("b", null,
                                    FOURNISSEURS_GAMME_MANQUANTE.length,
                                    " des 77 r\u00E9f\u00E9rences manquantes"),
                                " de la gamme r\u00E9seau ont \u00E9t\u00E9 retrouv\u00E9es chez au moins un des 3 fournisseurs.")),
                        React.createElement(Card, { style: { borderLeft: "5px solid #DC2626", marginBottom: 16 } },
                            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 4 } },
                                React.createElement(SectionTitle, { color: "#DC2626" }, "\uD83D\uDCB0 Priorit\u00E9s d'achat \u2014 top 8 par cat\u00E9gorie")),
                            React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 12 } }, "3 logiques diff\u00E9rentes, non fusionn\u00E9es en un score unique \u2014 pr\u00E9sent\u00E9es c\u00F4te \u00E0 c\u00F4te pour ne rien fabriquer. D\u00E9tail complet dans l'onglet Fournisseurs."),
                            React.createElement("div", { className: "grid-c3", style: { gap: 16 } },
                                React.createElement("div", null,
                                    React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 } },
                                        React.createElement("div", { style: { fontSize: 11, fontWeight: 800, color: "#334155", textTransform: "uppercase", letterSpacing: "0.4px" } }, "\uD83E\uDDFE Meilleures marges \u2014 TVA classique")),
                                    React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } },
                                        topAffairesClassiqueP.map((d, i) => React.createElement("div", { key: i, style: { padding: "9px 12px", borderRadius: 9, background: "#F8FAFC", borderLeft: `3px solid ${SOURCE_C[d.source]}` } },
                                            React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 } },
                                                React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, minWidth: 0 } },
                                                    React.createElement(BrandBadge, { brand: d.brand }),
                                                    React.createElement("span", { style: { fontWeight: 800, fontSize: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, d.modele)),
                                                React.createElement("span", { style: { fontWeight: 900, fontSize: 13, color: "#334155", whiteSpace: "nowrap" } },
                                                    "+",
                                                    d.margeEstimee,
                                                    "\u20AC")),
                                            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, marginTop: 5, flexWrap: "wrap" } },
                                                React.createElement(SourceBadge, { source: d.source }),
                                                React.createElement("span", { style: { fontSize: 10.5, color: "#888" } },
                                                    d.prixFournisseur,
                                                    "\u20AC HT \u00B7 ",
                                                    d.stockDispo,
                                                    " en stock")))),
                                        topAffairesClassiqueP.length === 0 && React.createElement("div", { style: { fontSize: 11, color: "#ccc", padding: "12px 0" } }, "Aucune donn\u00E9e")),
                                    React.createElement("button", { onClick: () => allerVers("affaires"), style: { marginTop: 10, background: "none", border: "none", color: "#334155", fontWeight: 800, fontSize: 11, cursor: "pointer", padding: 0, textDecoration: "underline" } }, "Voir la liste compl\u00E8te \u2192")),
                                React.createElement("div", null,
                                    React.createElement("div", { style: { fontSize: 11, fontWeight: 800, color: "#0F766E", textTransform: "uppercase", letterSpacing: "0.4px", marginBottom: 8 } }, "\uD83D\uDCCE Meilleures marges \u2014 TVA sur marge"),
                                    React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } },
                                        topAffairesMargeP.map((d, i) => React.createElement("div", { key: i, style: { padding: "9px 12px", borderRadius: 9, background: "#F0FDFA", borderLeft: `3px solid ${SOURCE_C[d.source]}` } },
                                            React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 } },
                                                React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, minWidth: 0 } },
                                                    React.createElement(BrandBadge, { brand: d.brand }),
                                                    React.createElement("span", { style: { fontWeight: 800, fontSize: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, d.modele)),
                                                React.createElement("span", { style: { fontWeight: 900, fontSize: 13, color: "#0F766E", whiteSpace: "nowrap" } },
                                                    "+",
                                                    d.margeEstimee,
                                                    "\u20AC")),
                                            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, marginTop: 5, flexWrap: "wrap" } },
                                                React.createElement(SourceBadge, { source: d.source }),
                                                React.createElement("span", { style: { fontSize: 10.5, color: "#888" } },
                                                    d.prixFournisseur,
                                                    "\u20AC HT \u00B7 ",
                                                    d.stockDispo,
                                                    " en stock")))),
                                        topAffairesMargeP.length === 0 && React.createElement("div", { style: { fontSize: 11, color: "#ccc", padding: "12px 0" } }, "Aucune donn\u00E9e")),
                                    React.createElement("button", { onClick: () => allerVers("affaires"), style: { marginTop: 10, background: "none", border: "none", color: "#0F766E", fontWeight: 800, fontSize: 11, cursor: "pointer", padding: 0, textDecoration: "underline" } }, "Voir la liste compl\u00E8te \u2192")),
                                React.createElement("div", null,
                                    React.createElement("div", { style: { fontSize: 11, fontWeight: 800, color: "#7C3AED", textTransform: "uppercase", letterSpacing: "0.4px", marginBottom: 8 } }, "\uD83E\uDDE9 Gamme manquante la + demand\u00E9e"),
                                    React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } },
                                        topGammeP.map((g, i) => {
                                            const cands = [{ source: "DIPLI", prix: g.prixDipli }, { source: "FOXWAY", prix: g.prixFoxway }, { source: "RECOMMERCE", prix: g.prixRecommerce }].filter(c => c.prix != null).sort((a, b) => a.prix - b.prix);
                                            const meilleur = cands[0];
                                            return React.createElement("div", { key: i, style: { padding: "9px 12px", borderRadius: 9, background: "#FAFAFA", borderLeft: `3px solid ${meilleur ? SOURCE_C[meilleur.source] : "#eee"}` } },
                                                React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 } },
                                                    React.createElement("span", { style: { fontWeight: 800, fontSize: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, g.ref),
                                                    React.createElement("span", { style: { fontWeight: 900, fontSize: 13, color: "#7C3AED", whiteSpace: "nowrap" } },
                                                        g.demandePct,
                                                        "%")),
                                                React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, marginTop: 5, flexWrap: "wrap" } }, meilleur ? React.createElement(React.Fragment, null,
                                                    React.createElement(SourceBadge, { source: meilleur.source }),
                                                    React.createElement("span", { style: { fontSize: 10.5, color: "#888" } },
                                                        meilleur.prix,
                                                        "\u20AC HT")) : React.createElement("span", { style: { fontSize: 10.5, color: "#ccc" } }, "Non trouv\u00E9")));
                                        }),
                                        topGammeP.length === 0 && React.createElement("div", { style: { fontSize: 11, color: "#ccc", padding: "12px 0" } }, "Aucune donn\u00E9e")),
                                    React.createElement("button", { onClick: () => allerVers("gamme"), style: { marginTop: 10, background: "none", border: "none", color: "#7C3AED", fontWeight: 800, fontSize: 11, cursor: "pointer", padding: 0, textDecoration: "underline" } }, "Voir la liste compl\u00E8te \u2192")))),
                        React.createElement(Card, { style: { borderLeft: "5px solid #DC2626" } },
                            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 4 } },
                                React.createElement(SectionTitle, { color: "#DC2626" }, "\uD83D\uDCD0 Plus gros \u00E9carts TVA classique vs TVA marge")),
                            React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 12 } }, "Top 8 des mod\u00E8les o\u00F9 les 2 r\u00E9gimes existent chez au moins un fournisseur, tri\u00E9s par \u00E9cart absolu d\u00E9croissant."),
                            React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } },
                                topEcartsP.map((e, i) => React.createElement("div", { key: i, style: { display: "grid", gridTemplateColumns: "1.3fr 1.2fr 1.2fr 110px", gap: 12, alignItems: "center", padding: "9px 12px", borderRadius: 9, background: i % 2 === 0 ? "#FAFAFA" : WHITE } },
                                    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6 } },
                                        React.createElement(BrandBadge, { brand: e.brand }),
                                        React.createElement("span", { style: { fontWeight: 800, fontSize: 12 } }, e.modele)),
                                    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" } },
                                        React.createElement(SourceBadge, { source: e.sourceClassique }),
                                        React.createElement("span", { style: { fontWeight: 800, fontSize: 12 } },
                                            e.prixClassique,
                                            "\u20AC")),
                                    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" } },
                                        React.createElement(SourceBadge, { source: e.sourceMarge }),
                                        React.createElement("span", { style: { fontWeight: 800, fontSize: 12 } },
                                            e.prixMarge,
                                            "\u20AC")),
                                    React.createElement("div", null,
                                        React.createElement("div", { style: { fontWeight: 900, fontSize: 13, color: e.ecart > 0 ? "#0F766E" : "#334155" } },
                                            e.ecart > 0 ? "+" : "",
                                            e.ecart,
                                            "\u20AC"),
                                        React.createElement("div", { style: { fontSize: 9, color: "#aaa" } },
                                            e.moinsCher,
                                            " moins cher")))),
                                topEcartsP.length === 0 && React.createElement("div", { style: { fontSize: 11, color: "#ccc", padding: "12px 0" } }, "Aucune donn\u00E9e")),
                            React.createElement("button", { onClick: () => allerVers("comparatif"), style: { marginTop: 12, background: "none", border: "none", color: "#DC2626", fontWeight: 800, fontSize: 11, cursor: "pointer", padding: 0, textDecoration: "underline" } },
                                "Voir la liste compl\u00E8te (",
                                FOURNISSEURS_ECART_TVA.length,
                                ") \u2192")));
                })(),
                tab === "rotation" && (() => {
                    const filtered = ROTATION_PAR_MODELE.filter(r => !rotSearch.trim() || `${r.brand} ${r.modele}`.toLowerCase().includes(rotSearch.trim().toLowerCase()));
                    const fiables = filtered.filter(r => r.nVentes >= 3);
                    const parDelai = [...fiables].sort((a, b) => a.delaiMoyen - b.delaiMoyen);
                    const plusRapide = parDelai[0];
                    const plusLent = parDelai[parDelai.length - 1];
                    const delaiMoyenGlobal = fiables.length ? Math.round(fiables.reduce((s, r) => s + r.delaiMoyen, 0) / fiables.length) : null;
                    const top10Rapides = parDelai.slice(0, 10);
                    const top10Lents = [...parDelai].reverse().slice(0, 10);
                    const rotSorted = sortRows(filtered, sortRot.key, sortRot.dir);
                    const rotPageClamped = Math.min(Math.max(1, rotPage), Math.max(1, Math.ceil(rotSorted.length / PAGE_SIZE)));
                    const rotPageRows = rotSorted.slice((rotPageClamped - 1) * PAGE_SIZE, rotPageClamped * PAGE_SIZE);
                    const rotColor = pct => pct == null ? "#ccc" : pct < 0 ? RED : pct < 30 ? "#D97706" : "#059669";
                    // Modèle → nom court SANS répéter la marque (le champ "modele" garde la marque en tête, ex.
                    // "APPLE IPHONE 13", d'où le "APPLE APPLE IPHONE 13" avant correctif) : lisible dans les graphiques.
                    const nomSansMarque = r => r.modele.startsWith(r.brand + " ") ? r.modele.slice(r.brand.length + 1) : r.modele;
                    const nomCourt = r => { const n = `${r.brand} ${nomSansMarque(r)}`; return n.length > 22 ? n.slice(0, 22) + "…" : n; };
                    // Score de rotation en 3 paliers (rapide/moyen/lent), calculé par PERCENTILE parmi les modèles à
                    // historique fiable (ajouté pour donner un repère visuel immédiat en plus des jours bruts, qui
                    // sinon ne "parlent" pas d'un coup d'œil — demande manager "on voit pas grand chose, pas jolie").
                    const TIER_CFG = {
                        rapide: { label: "🚀 Rapide", bg: "#ECFDF5", color: "#059669" },
                        moyen: { label: "⏳ Moyen", bg: "#FFFBEB", color: "#D97706" },
                        lent: { label: "🐢 Lent", bg: "#FEF2F2", color: RED },
                    };
                    const tierMap = {};
                    parDelai.forEach((r, i) => {
                        const p = parDelai.length > 1 ? i / (parDelai.length - 1) : 0;
                        tierMap[r.brand + "|" + r.modele] = p < 0.33 ? "rapide" : p < 0.66 ? "moyen" : "lent";
                    });
                    return React.createElement("div", null,
                        React.createElement(InfoBox, { icon: "\uD83D\uDD04", color: "#0369A1", bg: "#F0F9FF", border: "#BAE6FD", short: React.createElement(React.Fragment, null,
                                React.createElement("b", null, "D\u00E9lai de vente r\u00E9el par mod\u00E8le"),
                                " \u00B7 calcul\u00E9 \u00E0 partir de notre propre historique de ventes, pas une donn\u00E9e officielle"), full: React.createElement(React.Fragment, null,
                                "Pour chaque mod\u00E8le (marque + nom, couleur/stockage ignor\u00E9s), calcul du d\u00E9lai r\u00E9el moyen entre l'achat et la vente sur tout l'historique disponible (",
                                HISTORIQUE_VENDUS.length,
                                " ventes au total). En dessous de 3 ventes historiques pour un mod\u00E8le donn\u00E9, l'\u00E9chantillon est jug\u00E9 trop faible pour \u00EAtre fiable : aucune statistique n'est affich\u00E9e (\"\u2014\") plut\u00F4t que d'inventer un chiffre. Colonne ",
                                React.createElement("b", null, "VITESSE"),
                                " : classement en 3 tiers (rapide/moyen/lent) par comparaison avec les autres mod\u00E8les fiables \u2014 un rep\u00E8re relatif, pas un jugement absolu. Colonne ",
                                React.createElement("b", null, "% ROTATION ACTUEL"),
                                " : moyenne, pour les articles encore en rayon de ce mod\u00E8le, du m\u00EAme calcul que la colonne ROTATION de l'onglet Mon Stock (\u00E2ge actuel de chaque article vs d\u00E9lai moyen du mod\u00E8le) \u2014 barre \u00E0 droite du centre (verte) = ce mod\u00E8le se vend en ce moment plus vite que sa propre moyenne, \u00E0 gauche (rouge) = il tra\u00EEne plus que d'habitude.") }),
                        React.createElement("div", { className: "grid-4", style: { marginBottom: 16 } },
                            React.createElement(KPI, { small: true, icon: "\u23F1", label: "D\u00E9lai moyen global", value: delaiMoyenGlobal != null ? `${delaiMoyenGlobal}j` : "—", sub: `Sur ${fiables.length} modèles avec historique fiable (≥3 ventes)`, color: "#2563EB" }),
                            React.createElement(KPI, { small: true, icon: "\uD83D\uDE80", label: "Rotation la + rapide", value: plusRapide ? `${plusRapide.delaiMoyen}j` : "—", sub: plusRapide ? `${plusRapide.brand} ${nomSansMarque(plusRapide)}` : "", color: "#059669" }),
                            React.createElement(KPI, { small: true, icon: "\uD83D\uDC0C", label: "Rotation la + lente", value: plusLent ? `${plusLent.delaiMoyen}j` : "—", sub: plusLent ? `${plusLent.brand} ${nomSansMarque(plusLent)}` : "", color: RED }),
                            React.createElement(KPI, { small: true, icon: "\uD83D\uDCCA", label: "Mod\u00E8les avec historique fiable", value: `${fiables.length} / ${ROTATION_PAR_MODELE.length}`, sub: "Minimum 3 ventes historiques requis", color: "#7C3AED" })),
                        React.createElement("div", { className: "grid-c2", style: { marginBottom: 14 } },
                            React.createElement(Card, { style: { borderLeft: "5px solid #059669" } },
                                React.createElement(SectionTitle, { color: "#059669" }, "\uD83D\uDE80 Top 10 \u00B7 Rotation la + rapide"),
                                React.createElement(ResponsiveContainer, { width: "100%", height: 320 },
                                    React.createElement(BarChart, { data: top10Rapides.map(r => ({ nom: nomCourt(r), jours: r.delaiMoyen })), layout: "vertical", margin: { right: 34 } },
                                        React.createElement(XAxis, { type: "number", tick: { fontSize: 10 } }),
                                        React.createElement(YAxis, { type: "category", dataKey: "nom", tick: { fontSize: 11, fontWeight: 600 }, width: 160 }),
                                        React.createElement(Tooltip, { formatter: v => [`${v}j`, "Délai moyen"] }),
                                        React.createElement(Bar, { dataKey: "jours", fill: "#059669", radius: [0, 4, 4, 0], barSize: 16 },
                                            React.createElement(LabelList, { dataKey: "jours", position: "right", formatter: v => `${v}j`, style: { fontSize: 11, fontWeight: 800, fill: "#059669" } }))))),
                            React.createElement(Card, { style: { borderLeft: `5px solid ${RED}` } },
                                React.createElement(SectionTitle, { color: RED }, "\uD83D\uDC0C Top 10 \u00B7 Rotation la + lente"),
                                React.createElement(ResponsiveContainer, { width: "100%", height: 320 },
                                    React.createElement(BarChart, { data: top10Lents.map(r => ({ nom: nomCourt(r), jours: r.delaiMoyen })), layout: "vertical", margin: { right: 34 } },
                                        React.createElement(XAxis, { type: "number", tick: { fontSize: 10 } }),
                                        React.createElement(YAxis, { type: "category", dataKey: "nom", tick: { fontSize: 11, fontWeight: 600 }, width: 160 }),
                                        React.createElement(Tooltip, { formatter: v => [`${v}j`, "Délai moyen"] }),
                                        React.createElement(Bar, { dataKey: "jours", fill: RED, radius: [0, 4, 4, 0], barSize: 16 },
                                            React.createElement(LabelList, { dataKey: "jours", position: "right", formatter: v => `${v}j`, style: { fontSize: 11, fontWeight: 800, fill: RED } })))))),
                        React.createElement(Card, null,
                            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 } },
                                React.createElement("div", { style: { fontWeight: 800, fontSize: 14 } },
                                    "\uD83D\uDCCB Tous les mod\u00E8les (",
                                    rotSorted.length,
                                    ")"),
                                React.createElement("input", { value: rotSearch, onChange: e => { setRotSearch(e.target.value); setRotPage(1); }, placeholder: "Rechercher une marque ou un mod\u00E8le\u2026", style: { border: "1.5px solid #E5E7EB", borderRadius: 8, padding: "7px 12px", fontSize: 12, outline: "none", minWidth: 220 } })),
                            React.createElement("div", { style: { overflowX: "auto" } },
                                React.createElement("table", { style: { width: "100%", borderCollapse: "collapse", minWidth: 960 } },
                                    React.createElement("thead", null,
                                        React.createElement("tr", { style: { background: "#1A1A1A" } },
                                            React.createElement(ThSort, { label: "MARQUE", sortKey: "brand", sort: sortRot, onSort: onSortRot }),
                                            React.createElement(ThSort, { label: "MOD\u00C8LE", sortKey: "modele", sort: sortRot, onSort: onSortRot }),
                                            React.createElement(ThSort, { label: "VENTES HISTORIQUE", sortKey: "nVentes", sort: sortRot, onSort: onSortRot }),
                                            React.createElement(ThSort, { label: "D\u00C9LAI MOYEN", sortKey: "delaiMoyen", sort: sortRot, onSort: onSortRot }),
                                            React.createElement("th", { style: { padding: "8px 12px", textAlign: "left", fontSize: 10, color: WHITE, fontWeight: 800, textTransform: "uppercase", whiteSpace: "nowrap" } }, "VITESSE"),
                                            React.createElement(ThSort, { label: "D\u00C9LAI M\u00C9DIAN", sortKey: "delaiMedian", sort: sortRot, onSort: onSortRot }),
                                            React.createElement("th", { style: { padding: "8px 12px", textAlign: "left", fontSize: 10, color: WHITE, fontWeight: 800, textTransform: "uppercase", whiteSpace: "nowrap" } }, "MIN / MAX"),
                                            React.createElement(ThSort, { label: "STOCK ACTUEL", sortKey: "stockActuel", sort: sortRot, onSort: onSortRot }),
                                            React.createElement(ThSort, { label: "% ROTATION ACTUEL", sortKey: "rotationMoyenneActuelle", sort: sortRot, onSort: onSortRot }))),
                                    React.createElement("tbody", null,
                                        rotPageRows.map((r, i) => {
                                            const tier = tierMap[r.brand + "|" + r.modele];
                                            const tcfg = tier ? TIER_CFG[tier] : null;
                                            const pct = r.rotationMoyenneActuelle;
                                            const pctClamped = pct == null ? 0 : Math.max(-100, Math.min(100, pct));
                                            const barWidth = Math.min(50, Math.abs(pctClamped) / 2);
                                            const isNeg = pctClamped < 0;
                                            return React.createElement("tr", { key: r.brand + "|" + r.modele, className: "ec-row-hover", style: { background: i % 2 === 0 ? WHITE : "#FAFAFA", borderBottom: "1px solid #F5F5F5" } },
                                                React.createElement("td", { style: { padding: "8px 12px" } },
                                                    React.createElement(BrandBadge, { brand: r.brand })),
                                                React.createElement("td", { style: { padding: "8px 12px", fontWeight: 700, fontSize: 12 } }, r.modele),
                                                React.createElement("td", { style: { padding: "8px 12px", fontSize: 12, color: r.nVentes < 3 ? "#ccc" : "#444" } },
                                                    r.nVentes,
                                                    r.nVentes < 3 ? " (insuffisant)" : ""),
                                                React.createElement("td", { style: { padding: "8px 12px", fontWeight: 800, fontSize: 12 } }, r.delaiMoyen != null ? `${r.delaiMoyen}j` : "—"),
                                                React.createElement("td", { style: { padding: "8px 12px" } }, tcfg
                                                    ? React.createElement("span", { style: { background: tcfg.bg, color: tcfg.color, borderRadius: 20, padding: "3px 10px", fontSize: 11, fontWeight: 800, whiteSpace: "nowrap" } }, tcfg.label)
                                                    : React.createElement("span", { style: { fontSize: 10.5, color: "#ccc" } }, "\u2014")),
                                                React.createElement("td", { style: { padding: "8px 12px", fontSize: 12 } }, r.delaiMedian != null ? `${r.delaiMedian}j` : "—"),
                                                React.createElement("td", { style: { padding: "8px 12px", fontSize: 11, color: "#888" } }, r.delaiMin != null ? `${r.delaiMin}j – ${r.delaiMax}j` : "—"),
                                                React.createElement("td", { style: { padding: "8px 12px", fontSize: 12, fontWeight: 700 } }, r.stockActuel),
                                                React.createElement("td", { style: { padding: "8px 12px", minWidth: 150 } }, pct != null
                                                    ? React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
                                                        React.createElement("div", { style: { position: "relative", width: 80, height: 9, background: "#F0F0F0", borderRadius: 5, overflow: "hidden", flexShrink: 0 } },
                                                            React.createElement("div", { style: { position: "absolute", left: "50%", top: 0, bottom: 0, width: 1, background: "#ccc" } }),
                                                            React.createElement("div", { style: { position: "absolute", top: 0, bottom: 0, [isNeg ? "right" : "left"]: "50%", width: `${barWidth}%`, background: rotColor(pct), borderRadius: 5 } })),
                                                        React.createElement("span", { style: { fontSize: 11, fontWeight: 800, color: rotColor(pct), minWidth: 34 } },
                                                            pct > 0 ? "+" : "",
                                                            pct,
                                                            "%"))
                                                    : React.createElement("span", { style: { fontSize: 10.5, color: "#ccc" } }, "\u2014")));
                                        }),
                                        rotPageRows.length === 0 && React.createElement("tr", null,
                                            React.createElement("td", { colSpan: 9, style: { padding: "36px", textAlign: "center", color: "#ccc" } }, "Aucun mod\u00E8le ne correspond \u00E0 cette recherche"))))),
                            React.createElement(Pagination, { page: rotPageClamped, setPage: setRotPage, total: rotSorted.length })));
                })(),
                tab === "ia" && (() => {
                    // iaQuery/iaResult/iaLoading sont déclarés au niveau du composant App (cf. plus haut) — ne pas les
                    // redéclarer ici avec useState, sinon on retombe dans le bug d'appel conditionnel des Rules of Hooks.
                    //
                    // Simplifié le 03/07 matin à la demande du manager ("je vends pas l'iPhone à 1700 euros, tu sais
                    // quoi modifie tout le comparateur IA, tu fais juste en sorte de comparer les prix sur le marché") :
                    // le prix stock affiché à l'époque (prixVente) était une ESTIMATION par grille de marge, pas un vrai
                    // prix — comparer une estimation au marché n'avait aucun sens. Restauré le 03/07 soir : depuis que
                    // prixVente = vrai prix affiché en boutique (Liste_prix_de_vente_TLCE), la confrontation stock ↔
                    // marché redevient fiable → carte "Ta correspondance en stock" ci-dessous, en plus du comparatif
                    // 4 plateformes. Le contrôle de cohérence sur TOUT le stock reste dans la carte "Prix à vérifier" du
                    // Dashboard (même logique, mais appliquée à tout le stock d'un coup, pas juste à la recherche en cours).
                    const simulate = () => {
                        if (!iaQuery.trim()) {
                            return;
                        }
                        setIaLoading(true);
                        setTimeout(() => {
                            const match = bestMarketMatch(iaQuery, MARKET_PRICES);
                            setIaResult({ match, query: iaQuery });
                            setIaLoading(false);
                        }, 900);
                    };
                    const PF_COLORS = { lbc: "#FF6B35", bm: "#1C1C1C", fb: "#1877F2", ebay: "#16A34A", easycash: RED, neuf: "#D946EF" };
                    const PF_LABELS = { lbc: "Leboncoin", bm: "BackMarket", fb: "FB Marketplace", ebay: "eBay", easycash: "EasyCash (nous)", neuf: "Neuf (estimé)" };
                    return React.createElement("div", null,
                        React.createElement(InfoBox, { icon: "\uD83E\uDD16", color: "#0369A1", bg: "#F0F9FF", border: "#BAE6FD", short: React.createElement(React.Fragment, null,
                                React.createElement("b", null, "Comparateur simul\u00E9"),
                                " \u00B7 prix estim\u00E9s du march\u00E9 secondaire, pas des prix en temps r\u00E9el"), full: React.createElement(React.Fragment, null, "Prix march\u00E9 bas\u00E9s sur l'analyse du march\u00E9 secondaire fran\u00E7ais (grade B = r\u00E9f\u00E9rence) \u00B7 montants simul\u00E9s refl\u00E9tant des tendances r\u00E9elles, pas r\u00E9cup\u00E9r\u00E9s en direct des plateformes. Le prix neuf est une estimation du prix constructeur/grande distribution (certains mod\u00E8les anciens ne sont plus vendus neufs). Le prix stock affich\u00E9 en dessous, lui, est le vrai prix de vente en boutique (export du 03/07).") }),
                        React.createElement(Card, { style: { marginBottom: 14 } },
                            React.createElement("div", { style: { fontWeight: 800, fontSize: 15, marginBottom: 4 } }, "\uD83D\uDD0D Analyser un mod\u00E8le"),
                            React.createElement("div", { style: { fontSize: 12, color: "#888", marginBottom: 14 } }, "Entre une r\u00E9f\u00E9rence pour voir les prix du march\u00E9 sur les 4 plateformes"),
                            React.createElement("div", { style: { display: "flex", gap: 10 } },
                                React.createElement("input", { value: iaQuery, onChange: e => setIaQuery(e.target.value), onKeyDown: e => { if (e.key === "Enter")
                                        simulate(); }, placeholder: "EX: IPHONE 13, GALAXY S24, REDMI NOTE 13\u2026", style: { flex: 1, border: "1.5px solid #E5E7EB", borderRadius: 10, padding: "12px 16px", fontSize: 14, fontWeight: 700, outline: "none", textTransform: "uppercase" } }),
                                React.createElement("button", { onClick: simulate, disabled: iaLoading, style: { background: iaLoading ? "#F0F0F0" : RED, color: iaLoading ? "#aaa" : WHITE, border: "none", borderRadius: 10, padding: "12px 24px", fontWeight: 800, fontSize: 14, cursor: iaLoading ? "not-allowed" : "pointer", minWidth: 120 } }, iaLoading ? "⏳ Analyse…" : "🔍 Analyser"))),
                        iaResult && (() => {
                            const { match, query } = iaResult;
                            if (!match)
                                return React.createElement(Card, { key: query, className: "ec-tabfade", style: { textAlign: "center", padding: 40 } },
                                    React.createElement("div", { style: { fontSize: 32, marginBottom: 8 } }, "\uD83E\uDD37"),
                                    React.createElement("div", { style: { fontWeight: 700, fontSize: 15 } },
                                        "Mod\u00E8le \"",
                                        query,
                                        "\" non reconnu"),
                                    React.createElement("div", { style: { fontSize: 12, color: "#888", marginTop: 6 } }, "Essaie : IPHONE 13, GALAXY S24 ULTRA, REDMI 12C\u2026"));
                            const { key, prices } = match;
                            const sortedPF = Object.entries(prices).sort((a, b) => a[1] - b[1]);
                            const avgMarket = Math.round(Object.values(prices).reduce((s, v) => s + v, 0) / 4);
                            const best = sortedPF[0];
                            const stockMatches = stockMatchesForKey(key);
                            const easycashPrice = stockMatches.length ? Math.round(stockMatches.reduce((s, p) => s + p.prixVente, 0) / stockMatches.length) : null;
                            const newPrice = NEW_PRICES[key] || null;
                            const chartMax = Math.round(Math.max(...Object.values(prices), avgMarket, easycashPrice || 0, newPrice || 0) * 1.15);
                            const chartExtras = [];
                            if (easycashPrice != null)
                                chartExtras.push(["easycash", easycashPrice]);
                            if (newPrice != null)
                                chartExtras.push(["neuf", newPrice]);
                            const chartData = [...chartExtras, ...Object.entries(prices)]
                                .map(([pf, v]) => ({ pf: PF_LABELS[pf], pfId: pf, prix: v })).sort((a, b) => a.prix - b.prix);
                            const ecoPctVsNeuf = newPrice ? Math.round((1 - avgMarket / newPrice) * 100) : null;
                            return React.createElement("div", { key: query, className: "ec-tabfade" },
                                React.createElement(Card, { style: { marginBottom: 14, borderLeft: `5px solid ${RED}`, background: "linear-gradient(135deg,#fff,#FFF5F5)" } },
                                    React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 } },
                                        React.createElement("div", null,
                                            React.createElement("div", { style: { fontWeight: 900, fontSize: 20, marginBottom: 6 } }, key),
                                            React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } },
                                                React.createElement("span", { style: { background: "#F0F9FF", color: "#0369A1", border: "1px solid #BAE6FD", borderRadius: 20, padding: "3px 12px", fontSize: 12, fontWeight: 700 } },
                                                    "\uD83D\uDCCA Prix moyen march\u00E9 : ",
                                                    avgMarket,
                                                    "\u20AC"),
                                                React.createElement("span", { style: { background: "#ECFDF5", color: "#059669", border: "1px solid #BBF7D0", borderRadius: 20, padding: "3px 12px", fontSize: 12, fontWeight: 700 } },
                                                    "\u2705 Meilleur prix : ",
                                                    PF_LABELS[best[0]],
                                                    " \u00B7 ",
                                                    best[1],
                                                    "\u20AC"))),
                                        React.createElement("div", { style: { fontSize: 32 } }, "\uD83E\uDD16"))),
                                newPrice != null && React.createElement(Card, { style: { marginBottom: 14, borderLeft: "5px solid #9333EA", background: "linear-gradient(135deg,#fff,#FAF5FF)" } },
                                    React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 } },
                                        React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12 } },
                                            React.createElement("span", { style: { fontSize: 26 } }, "\uD83C\uDD95"),
                                            React.createElement("div", null,
                                                React.createElement("div", { style: { fontSize: 11, fontWeight: 800, color: "#9333EA", textTransform: "uppercase", letterSpacing: "0.4px" } }, "Prix neuf (estim\u00E9)"),
                                                React.createElement("div", { style: { fontSize: 10, color: "#888", marginTop: 1 } }, "Prix constructeur / grande distribution \u00B7 rep\u00E8re, pas un prix boutique en temps r\u00E9el"))),
                                        React.createElement("div", { style: { textAlign: "right" } },
                                            React.createElement("div", { style: { fontSize: 30, fontWeight: 900, color: "#9333EA", lineHeight: 1 } },
                                                newPrice,
                                                "\u20AC"),
                                            ecoPctVsNeuf != null && ecoPctVsNeuf > 0 && React.createElement("div", { style: { fontSize: 12, fontWeight: 800, color: "#059669", marginTop: 4 } },
                                                "-",
                                                ecoPctVsNeuf,
                                                "% en occasion (vs moyenne march\u00E9)")))),
                                React.createElement(Card, { style: { marginBottom: 14, borderLeft: "5px solid #2563EB" } },
                                    React.createElement(SectionTitle, { color: "#2563EB" },
                                        "\uD83D\uDCE6 Ta correspondance en stock (",
                                        stockMatches.length,
                                        ")"),
                                    stockMatches.length === 0
                                        ? React.createElement("div", { style: { fontSize: 12, color: "#888", padding: "6px 0" } },
                                            "Aucun exemplaire de \"",
                                            key,
                                            "\" actuellement en rayon.")
                                        : React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 8 } }, stockMatches.map((p, i) => {
                                            const ecart = Math.round(p.prixVente - avgMarket);
                                            const ecartPct = pctSafe(ecart, avgMarket);
                                            const hors = Math.abs(ecartPct) >= SEUIL_INCOHERENCE_PCT;
                                            return React.createElement("div", { key: i, style: { display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, padding: "8px 10px", borderRadius: 10, background: hors ? "#FFFBEB" : "#F9FAFB", border: `1px solid ${hors ? "#FDE68A" : "#F0F0F0"}` } },
                                                React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
                                                    React.createElement(SkuBadge, { sku: p.sku, size: 10 }),
                                                    React.createElement(GradePill, { grade: p.grade }),
                                                    React.createElement("span", { style: { fontSize: 11, color: "#888" } },
                                                        p.jours,
                                                        "j en rayon")),
                                                React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10 } },
                                                    React.createElement("span", { style: { fontWeight: 900, fontSize: 15 } },
                                                        p.prixVente,
                                                        "\u20AC"),
                                                    React.createElement("span", { style: { fontSize: 11, fontWeight: 800, color: ecart > 0 ? RED : "#059669" } },
                                                        ecart >= 0 ? "+" : "",
                                                        ecart,
                                                        "\u20AC vs march\u00E9 (",
                                                        ecartPct >= 0 ? "+" : "",
                                                        ecartPct,
                                                        "%)"),
                                                    hors && React.createElement("span", { style: { fontSize: 10, fontWeight: 800, color: "#D97706" } }, "\u26A0\uFE0F \u00E0 v\u00E9rifier")));
                                        }))),
                                React.createElement("div", { className: `grid-${4 + chartExtras.length}`, style: { marginBottom: 14 } }, [...chartExtras, ...Object.entries(prices)].map(([pf, prix]) => {
                                    var _a;
                                    const isBest = pf === best[0];
                                    const isUs = pf === "easycash";
                                    const isNeuf = pf === "neuf";
                                    return React.createElement("div", { key: pf, style: { background: isUs ? "#FEF2F2" : (isNeuf ? "#FDF4FF" : (isBest ? "#ECFDF5" : WHITE)), borderRadius: 14, padding: 16, border: `2px solid ${isUs ? RED : (isNeuf ? PF_COLORS.neuf : (isBest ? "#10B981" : "#E5E7EB"))}`, textAlign: "center" } },
                                        React.createElement("div", { style: { width: 12, height: 12, borderRadius: "50%", background: PF_COLORS[pf], margin: "0 auto 8px" } }),
                                        React.createElement("div", { style: { fontWeight: 800, fontSize: 13, marginBottom: 6 } }, PF_LABELS[pf]),
                                        isUs
                                            ? React.createElement("div", { style: { fontSize: 10, color: RED, fontWeight: 700, marginBottom: 4 } }, "\uD83C\uDFE0 NOTRE PRIX")
                                            : isNeuf
                                                ? React.createElement("div", { style: { fontSize: 10, color: PF_COLORS.neuf, fontWeight: 700, marginBottom: 4 } }, "\uD83C\uDD95 ESTIM\u00C9")
                                                : (isBest && React.createElement("div", { style: { fontSize: 10, color: "#059669", fontWeight: 700, marginBottom: 4 } }, "\u2B50 MOINS CHER")),
                                        React.createElement("div", { style: { fontSize: 26, fontWeight: 900, color: PF_COLORS[pf] } },
                                            prix,
                                            "\u20AC"),
                                        isUs
                                            ? React.createElement("div", { style: { fontSize: 10, fontWeight: 800, marginTop: 2, color: prix > avgMarket ? RED : "#059669" } },
                                                prix > avgMarket ? "+" : "",
                                                Math.round(prix - avgMarket),
                                                "\u20AC vs moyenne march\u00E9")
                                            : isNeuf
                                                ? React.createElement("div", { style: { fontSize: 10, fontWeight: 800, marginTop: 2, color: "#059669" } },
                                                    "-",
                                                    Math.round((1 - avgMarket / prix) * 100),
                                                    "% en occasion")
                                                : React.createElement("div", { style: { fontSize: 10, color: "#888", marginTop: 2 } }, "Grade B \u00B7 march\u00E9"),
                                        !isUs && !isNeuf && React.createElement("a", { href: (_a = PLATFORMS.find(p => p.id === pf)) === null || _a === void 0 ? void 0 : _a.url(query), target: "_blank", rel: "noreferrer", style: { display: "block", marginTop: 8, background: PF_COLORS[pf], color: WHITE, borderRadius: 6, padding: "5px 0", fontSize: 11, fontWeight: 700, textDecoration: "none" } }, "Voir \u2192"));
                                })),
                                React.createElement(Card, { style: { marginBottom: 14 } },
                                    React.createElement(SectionTitle, { color: "#0369A1" },
                                        "\uD83D\uDCCA Positionnement ",
                                        easycashPrice != null ? "· EasyCash vs le marché" : "de chaque plateforme vs la moyenne"),
                                    React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 10 } },
                                        "Tri\u00E9 du moins cher au plus cher \u00B7 rep\u00E8re violet pointill\u00E9 = moyenne march\u00E9 (",
                                        avgMarket,
                                        "\u20AC)",
                                        easycashPrice != null && React.createElement(React.Fragment, null,
                                            " \u00B7 ",
                                            React.createElement("b", { style: { color: RED } }, "barre rouge = EasyCash (nous)")),
                                        newPrice != null && React.createElement(React.Fragment, null,
                                            " \u00B7 ",
                                            React.createElement("b", { style: { color: PF_COLORS.neuf } }, "barre fuchsia = Neuf (estim\u00E9)"))),
                                    React.createElement(ResponsiveContainer, { width: "100%", height: 40 + chartData.length * 32 },
                                        React.createElement(BarChart, { data: chartData, layout: "vertical", margin: { left: 10, right: 36 } },
                                            React.createElement(XAxis, { type: "number", domain: [0, chartMax], tick: { fontSize: 10 }, tickFormatter: v => `${v}€` }),
                                            React.createElement(YAxis, { type: "category", dataKey: "pf", tick: { fontSize: 12, fontWeight: 700 }, width: 95 }),
                                            React.createElement(Tooltip, { formatter: (v, n, props) => [`${v}€`, props.payload.pfId === "easycash" ? "Notre prix (EasyCash)" : props.payload.pfId === "neuf" ? "Prix neuf (estimé)" : "Prix marché"] }),
                                            React.createElement(ReferenceLine, { x: avgMarket, stroke: "#7C3AED", strokeDasharray: "5 4", strokeWidth: 2, label: { value: `Moyenne ${avgMarket}€`, position: "top", fill: "#7C3AED", fontSize: 11, fontWeight: 800 } }),
                                            React.createElement(Bar, { dataKey: "prix", radius: [0, 4, 4, 0], label: { position: "right", fontSize: 11, fontWeight: 800, formatter: v => `${v}€` } }, chartData.map((d, i) => React.createElement(Cell, { key: i, fill: PF_COLORS[d.pfId], stroke: d.pfId === "easycash" ? "#7F1D1D" : d.pfId === "neuf" ? "#86198F" : "none", strokeWidth: d.pfId === "easycash" || d.pfId === "neuf" ? 1.5 : 0 })))))),
                                React.createElement(Card, { style: { borderLeft: `4px solid #7C3AED`, background: "#FAFAFF" } },
                                    React.createElement("div", { style: { fontWeight: 800, fontSize: 14, color: "#7C3AED", marginBottom: 10 } }, "\uD83E\uDD16 Analyse march\u00E9"),
                                    React.createElement("div", { style: { background: "#F0FDF4", borderRadius: 10, padding: 12, fontSize: 12 } },
                                        React.createElement("div", { style: { fontWeight: 700, color: "#059669", marginBottom: 6 } }, "\uD83D\uDCA1 Achat conseill\u00E9"),
                                        React.createElement("div", { style: { color: "#555", lineHeight: 1.7 } },
                                            "Marge cible 30% : ",
                                            React.createElement("b", null,
                                                Math.round(avgMarket * 0.70),
                                                "\u20AC"),
                                            " max \u00E0 l'achat")),
                                    (() => {
                                        var _a;
                                        // Conseil terrain curé par modèle (ajouté 02/07) — reprend la base MARKET_DB, jusque-là
                                        // définie mais jamais utilisée nulle part dans l'appli (code mort). Complète le graphique
                                        // et la recommandation d'achat ci-dessus par une note qualitative quand elle existe.
                                        const conseil = (_a = getMarketData(key)) === null || _a === void 0 ? void 0 : _a.conseil;
                                        return conseil ? React.createElement("div", { style: { marginTop: 10, paddingTop: 10, borderTop: "1px solid #EDE9FE", fontSize: 12, color: "#6D28D9" } },
                                            "\uD83D\uDCDD ",
                                            React.createElement("b", null, "Note terrain :"),
                                            " ",
                                            conseil) : null;
                                    })()));
                        })(),
                        !iaResult && React.createElement(Card, null,
                            React.createElement(SectionTitle, null, "\uD83D\uDCCB Mod\u00E8les disponibles dans la base"),
                            React.createElement("div", { className: "grid-3", style: {} }, Object.entries(MARKET_PRICES).map(([k, v]) => React.createElement("div", { key: k, onClick: () => { setIaQuery(k); }, style: { background: "#FAFAFA", borderRadius: 8, padding: "8px 12px", cursor: "pointer", border: "1px solid #E5E7EB", display: "flex", justifyContent: "space-between", alignItems: "center" } },
                                React.createElement("span", { style: { fontSize: 11, fontWeight: 700 } }, k),
                                React.createElement("span", { style: { fontSize: 11, color: "#2563EB", fontWeight: 800 } },
                                    v.bm,
                                    "\u20AC"))))));
                })(),
                tab === "historique" && (() => {
                    const hBrands = ["TOUS", ...Object.keys(HISTORIQUE_ENRICHI.reduce((a, p) => { a[p.brand] = 1; return a; }, {})).sort((a, b) => HISTORIQUE_ENRICHI.filter(p => p.brand === b).length - HISTORIQUE_ENRICHI.filter(p => p.brand === a).length)];
                    const hFiltered = sortRows(HISTORIQUE_ENRICHI.filter(p => (hBrandF === "TOUS" || p.brand === hBrandF) && (hDelaiF === "TOUS" || p.statutVente === "VIEUX") && matchesQuery(p, hSearch)), sortHist.key, sortHist.dir);
                    const vendus = HISTORIQUE_ENRICHI.filter(p => p.statut === "VENDU");
                    const margeTotale = vendus.reduce((s, p) => s + (p.marge || 0), 0);
                    const ancienStockVendu = vendus.filter(p => p.statutVente === "VIEUX");
                    const delaiMoyen = vendus.length ? Math.round(vendus.reduce((s, p) => s + (p.joursAvantVente || 0), 0) / vendus.length) : 0;
                    const delaiColor = j => j >= 60 ? RED : j >= 30 ? "#D97706" : j >= 15 ? "#2563EB" : "#059669";
                    return React.createElement("div", null,
                        React.createElement(InfoBox, { icon: "\uD83D\uDCDC", short: React.createElement(React.Fragment, null,
                                React.createElement("b", null,
                                    HISTORIQUE_ENRICHI.length,
                                    " t\u00E9l\u00E9phones d\u00E9j\u00E0 vendus"),
                                " \u00B7 recherche et filtre libres, ind\u00E9pendants du stock actuel"), full: React.createElement(React.Fragment, null, "Construit \u00E0 partir des vraies transactions de caisse (10/12/2025 \u2192 07/07/2026). Ne contient que les t\u00E9l\u00E9phones qui ne sont plus en stock aujourd'hui \u00B7 pour le stock actuel, voir l'onglet \"Mon Stock\".") }),
                        React.createElement("div", { className: "grid-4", style: { marginBottom: 16 } },
                            React.createElement(KPI, { small: true, icon: "\uD83D\uDCDC", label: "Total historique", value: HISTORIQUE_ENRICHI.length, sub: "T\u00E9l\u00E9phones sortis du stock", color: RED }),
                            React.createElement(KPI, { small: true, icon: "\u2705", label: "Vendus confirm\u00E9s", value: vendus.length, sub: `${HISTORIQUE_ENRICHI.length - vendus.length} à vérifier`, color: "#059669" }),
                            React.createElement(KPI, { small: true, icon: "\uD83D\uDCC8", label: "Marge cumul\u00E9e", value: `${Math.round(margeTotale).toLocaleString("fr-FR")}€`, sub: "Sur les ventes confirm\u00E9es", color: "#2563EB" }),
                            React.createElement(KPI, { small: true, icon: "\uD83D\uDD01", label: "Retours historiques", value: HISTORIQUE_ENRICHI.reduce((s, p) => s + (p.nRetoursHistorique || 0), 0), sub: "Avant la vente finale", color: "#D97706" })),
                        React.createElement("div", { className: "grid-c2", style: { marginBottom: 16 } },
                            React.createElement(KPI, { small: true, icon: "\u23F1", label: "D\u00E9lai de vente moyen", value: `${delaiMoyen}j`, sub: "Entre l'achat et la vente, sur les ventes confirm\u00E9es", color: "#2563EB" }),
                            React.createElement(KPI, { small: true, icon: "\uD83D\uDC22", label: "Ancien stock vendu (\u226560j)", value: ancienStockVendu.length, sub: `${vendus.length ? Math.round(ancienStockVendu.length / vendus.length * 100) : 0}% des ventes ont traîné ≥60j avant de partir`, color: RED })),
                        React.createElement(Card, { style: { marginBottom: 12, padding: "12px 16px" } },
                            React.createElement("div", { style: { display: "flex", gap: 5, marginBottom: 10 } }, [["TOUS", `Tous (${HISTORIQUE_ENRICHI.length})`], ["ANCIEN", `🐢 Ancien stock vendu · ≥60j (${ancienStockVendu.length})`]].map(([v, lbl]) => React.createElement("button", { key: v, onClick: () => { setHDelaiF(v); setHPage(1); }, style: { background: hDelaiF === v ? "#1A1A1A" : "#F0F0F0", color: hDelaiF === v ? WHITE : "#666", border: "none", borderRadius: 20, padding: "7px 14px", fontSize: 12, fontWeight: 800, cursor: "pointer" } }, lbl))),
                            React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" } },
                                React.createElement("input", { value: hSearch, onChange: e => { setHSearch(e.target.value); setHPage(1); }, placeholder: "\uD83D\uDD0D Mod\u00E8le, couleur, SKU/gencode\u2026", style: { border: "1px solid #E5E7EB", borderRadius: 24, padding: "7px 14px", fontSize: 13, outline: "none", flex: 1, minWidth: 180 } }),
                                React.createElement("div", { style: { display: "flex", gap: 5, flexWrap: "wrap" } }, hBrands.map(b => React.createElement("button", { key: b, onClick: () => { setHBrandF(b); setHPage(1); }, style: { background: hBrandF === b ? (BRAND_C[b] || RED) : "#F0F0F0", color: hBrandF === b ? WHITE : "#666", border: "none", borderRadius: 20, padding: "6px 11px", fontSize: 11, fontWeight: 700, cursor: "pointer" } }, b))),
                                React.createElement("span", { style: { fontSize: 12, color: "#888", fontWeight: 600, marginLeft: "auto" } },
                                    hFiltered.length,
                                    " article(s)"))),
                        React.createElement(Card, { style: { padding: 0, overflow: "hidden" } },
                            React.createElement("div", { className: "ec-hscroll" },
                                React.createElement("div", { style: { minWidth: 860, background: "#1A1A1A", padding: "9px 16px", display: "grid", gridTemplateColumns: "110px 1fr 90px 100px 100px 90px 80px 80px 90px", gap: 12 } },
                                    React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase", letterSpacing: "0.5px" } }, "SKU"),
                                    React.createElement(DivSort, { label: "R\u00C9F\u00C9RENCE", sortKey: "ref", sort: sortHist, onSort: onSortHist }),
                                    React.createElement(DivSort, { label: "MARQUE", sortKey: "brand", sort: sortHist, onSort: onSortHist }),
                                    React.createElement(DivSort, { label: "ACHET\u00C9 LE", sortKey: "dateAchat", sort: sortHist, onSort: onSortHist }),
                                    React.createElement(DivSort, { label: "VENDU LE", sortKey: "venduLe", sort: sortHist, onSort: onSortHist }),
                                    React.createElement(DivSort, { label: "D\u00C9LAI VENTE", sortKey: "joursAvantVente", sort: sortHist, onSort: onSortHist }),
                                    React.createElement(DivSort, { label: "PRIX VENTE", sortKey: "prixVente", sort: sortHist, onSort: onSortHist }),
                                    React.createElement(DivSort, { label: "MARGE", sortKey: "marge", sort: sortHist, onSort: onSortHist }),
                                    React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase", letterSpacing: "0.5px" } }, "STATUT")),
                                (() => {
                                    const hPageClamped = Math.min(Math.max(1, hPage), Math.max(1, Math.ceil(hFiltered.length / PAGE_SIZE)));
                                    const hPageRows = hFiltered.slice((hPageClamped - 1) * PAGE_SIZE, hPageClamped * PAGE_SIZE);
                                    return React.createElement(React.Fragment, null,
                                        hPageRows.map((p, i) => React.createElement("div", { key: i, className: "ec-row-hover", style: { minWidth: 860, padding: "9px 16px", display: "grid", gridTemplateColumns: "110px 1fr 90px 100px 100px 90px 80px 80px 90px", gap: 12, alignItems: "center", borderBottom: "1px solid #F5F5F5", background: i % 2 === 0 ? WHITE : "#FAFAFA" } },
                                            React.createElement(SkuBadge, { sku: p.sku, size: 10 }),
                                            React.createElement("div", { style: { fontWeight: 700, fontSize: 12 } }, p.ref),
                                            React.createElement(BrandBadge, { brand: p.brand }),
                                            React.createElement("span", { style: { fontSize: 11, color: "#888" } }, p.dateAchat),
                                            React.createElement("span", { style: { fontSize: 11, color: "#888" } }, p.venduLe || ""),
                                            p.joursAvantVente != null
                                                ? React.createElement("span", { style: { background: `${delaiColor(p.joursAvantVente)}18`, color: delaiColor(p.joursAvantVente), borderRadius: 20, padding: "3px 9px", fontSize: 11, fontWeight: 800, textAlign: "center", whiteSpace: "nowrap" } },
                                                    p.joursAvantVente >= 60 ? "🐢 " : "",
                                                    p.joursAvantVente,
                                                    "j")
                                                : React.createElement("span", { style: { color: "#ccc", fontSize: 11 } }),
                                            React.createElement("span", { style: { fontSize: 12, fontWeight: 700 } }, p.prixVente ? `${p.prixVente}€` : ""),
                                            React.createElement("span", { style: { fontSize: 12, fontWeight: 800, color: p.marge != null && p.marge < 0 ? RED : "#059669" } }, p.marge != null ? `${p.marge >= 0 ? "+" : ""}${Math.round(p.marge)}€` : ""),
                                            p.statut === "VENDU"
                                                ? React.createElement("span", { style: { background: "#F3F4F6", color: "#6B7280", borderRadius: 20, padding: "2px 9px", fontSize: 10, fontWeight: 800, textAlign: "center" } }, "\u2705 VENDU")
                                                : React.createElement("span", { style: { background: "#FEF2F2", color: RED, borderRadius: 20, padding: "2px 9px", fontSize: 10, fontWeight: 800, textAlign: "center" } }, "\u26AA \u00C0 V\u00C9RIFIER"))),
                                        hFiltered.length === 0 && React.createElement("div", { style: { padding: "36px", textAlign: "center", color: "#ccc" } },
                                            React.createElement("div", { style: { fontSize: 30, marginBottom: 6 } }, "\uD83D\uDCED"),
                                            "Aucun article trouv\u00E9"),
                                        React.createElement(Pagination, { page: hPageClamped, setPage: setHPage, total: hFiltered.length }));
                                })())));
                })(),
                tab === "gamme" && (() => {
                    // Toutes les lignes ci-dessous viennent de GAMME_REFERENCES_MANQUANTES, qui ne contient QUE les
                    // références à 0 exemplaire en stock (voir le filtre appliqué à la source, plus haut dans le
                    // fichier) — rien de ce qu'on a déjà en stock n'apparaît ici, comme demandé (02/07, manager).
                    const TOP_N = 15;
                    const topPriorite = GAMME_REFERENCES_MANQUANTES.slice(0, TOP_N); // déjà triée par demande décroissante à la source
                    const reste = GAMME_REFERENCES_MANQUANTES.slice(TOP_N);
                    const gBrands = ["TOUS", ...Object.keys(reste.reduce((a, p) => { a[p.brand] = 1; return a; }, {})).sort((a, b) => reste.filter(p => p.brand === b).length - reste.filter(p => p.brand === a).length)];
                    const gFiltered = sortRows(reste.filter(p => (gammeBrandF === "TOUS" || p.brand === gammeBrandF) && matchesQuery(p, gammeSearch)), sortGamme.key, sortGamme.dir);
                    const refsCouvertes = 80 - GAMME_REFERENCES_MANQUANTES.length;
                    const gPageClamped = Math.min(Math.max(1, gammePage), Math.max(1, Math.ceil(gFiltered.length / PAGE_SIZE)));
                    const gPageRows = gFiltered.slice((gPageClamped - 1) * PAGE_SIZE, gPageClamped * PAGE_SIZE);
                    return React.createElement("div", null,
                        React.createElement(InfoBox, { icon: "\uD83E\uDDE9", color: "#7C3AED", bg: "#F5F3FF", border: "#DDD6FE", short: React.createElement(React.Fragment, null,
                                React.createElement("b", null,
                                    GAMME_REFERENCES_MANQUANTES.length,
                                    " r\u00E9f\u00E9rences du r\u00E9seau"),
                                " \u00B7 0 exemplaire en stock, class\u00E9es par demande"), full: React.createElement(React.Fragment, null,
                                "Source r\u00E9elle : rapport r\u00E9seau \"Gamme par r\u00E9f\u00E9rence\" du ",
                                GAMME_DATE_RAPPORT,
                                " (Kyklos/EasyCash) \u00B7 les 80 r\u00E9f\u00E9rences les plus demand\u00E9es du r\u00E9seau (couvrant les premiers ~50% de la demande cumul\u00E9e), avec notre stock pour chacune. Celles list\u00E9es ici ont un stock vide (Volume/Vendable/Total) sur ce rapport : on n'en a aucun exemplaire \u00B7 tout ce qu'on a d\u00E9j\u00E0 en stock, m\u00EAme 1 seul exemplaire, est exclu. Tri\u00E9es par part de demande r\u00E9seau d\u00E9croissante, donc les plus prioritaires \u00E0 racheter en premier.") }),
                        React.createElement("div", { className: "grid-4", style: { marginBottom: 16 } },
                            React.createElement(KPI, { small: true, icon: "\uD83D\uDCCB", label: "R\u00E9f\u00E9rences de la gamme", value: 80, sub: "Rapport r\u00E9seau Kyklos", color: "#7C3AED" }),
                            React.createElement(KPI, { small: true, icon: "\u2705", label: "R\u00E9f\u00E9rences couvertes", value: refsCouvertes, sub: "Au moins 1 exemplaire en stock", color: "#059669" }),
                            React.createElement(KPI, { small: true, icon: "\uD83E\uDDE9", label: "R\u00E9f\u00E9rences manquantes", value: GAMME_REFERENCES_MANQUANTES.length, sub: "0 exemplaire en stock", color: RED }),
                            React.createElement(KPI, { small: true, icon: "\uD83D\uDCCA", label: "Taux de couverture", value: `${GAMME_TAUX_COUVERTURE}%`, sub: `Pondéré par la demande : ${GAMME_TAUX_COUVERTURE_PONDERE}%`, color: "#D97706" })),
                        React.createElement("div", { style: { background: "#F5F3FF", border: "1.5px solid #DDD6FE", borderRadius: 12, padding: "12px 16px", marginBottom: 16, fontSize: 12, color: "#5B21B6", fontWeight: 600 } },
                            "\uD83D\uDCA1 Couverture pond\u00E9r\u00E9e (",
                            GAMME_TAUX_COUVERTURE_PONDERE,
                            "%) sup\u00E9rieure \u00E0 la couverture simple (",
                            GAMME_TAUX_COUVERTURE,
                            "%) : on a plut\u00F4t les r\u00E9f\u00E9rences les plus demand\u00E9es, mais il manque de la profondeur de gamme sur le reste."),
                        React.createElement(Card, { style: { marginBottom: 16, borderLeft: "5px solid #7C3AED" } },
                            React.createElement(SectionTitle, { color: "#7C3AED" },
                                "\uD83D\uDD25 Priorit\u00E9 haute \u00B7 les ",
                                TOP_N,
                                " r\u00E9f\u00E9rences manquantes les plus demand\u00E9es du r\u00E9seau"),
                            React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } }, topPriorite.map((p, i) => React.createElement("div", { key: i, className: "ec-row-hover", style: { display: "grid", gridTemplateColumns: "28px 1fr 90px 90px 100px 1fr", gap: 12, alignItems: "center", padding: "9px 10px", borderRadius: 8, background: i % 2 === 0 ? "#FAFAFA" : WHITE } },
                                React.createElement("span", { style: { fontWeight: 900, fontSize: 13, color: "#7C3AED", textAlign: "center" } }, i + 1),
                                React.createElement("div", { style: { fontWeight: 700, fontSize: 12, letterSpacing: "0.2px" } }, p.ref),
                                React.createElement(BrandBadge, { brand: p.brand }),
                                React.createElement("span", { style: { background: "#F5F3FF", color: "#7C3AED", border: "1px solid #DDD6FE", borderRadius: 20, padding: "3px 9px", fontSize: 11, fontWeight: 800, textAlign: "center", whiteSpace: "nowrap" } },
                                    p.demandePct,
                                    "%"),
                                React.createElement("span", { style: { fontSize: 12, fontWeight: 700 } },
                                    p.price,
                                    "\u20AC"),
                                React.createElement(PlatformLinks, { query: p.ref, mini: true }))))),
                        React.createElement(SectionTitle, { color: "#666" },
                            "\uD83D\uDCCB Reste des r\u00E9f\u00E9rences manquantes (",
                            reste.length,
                            ")"),
                        React.createElement(Card, { style: { marginBottom: 12, padding: "12px 16px", marginTop: 8 } },
                            React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" } },
                                React.createElement("input", { value: gammeSearch, onChange: e => { setGammeSearch(e.target.value); setGammePage(1); }, placeholder: "\uD83D\uDD0D Mod\u00E8le, couleur, marque\u2026", style: { border: "1px solid #E5E7EB", borderRadius: 24, padding: "7px 14px", fontSize: 13, outline: "none", flex: 1, minWidth: 180 } }),
                                React.createElement("div", { style: { display: "flex", gap: 5, flexWrap: "wrap" } }, gBrands.map(b => React.createElement("button", { key: b, onClick: () => { setGammeBrandF(b); setGammePage(1); }, style: { background: gammeBrandF === b ? (BRAND_C[b] || RED) : "#F0F0F0", color: gammeBrandF === b ? WHITE : "#666", border: "none", borderRadius: 20, padding: "6px 11px", fontSize: 11, fontWeight: 700, cursor: "pointer" } }, b))),
                                React.createElement("span", { style: { fontSize: 12, color: "#888", fontWeight: 600, marginLeft: "auto" } },
                                    gFiltered.length,
                                    " r\u00E9f\u00E9rence(s)"))),
                        React.createElement(Card, { style: { padding: 0, overflow: "hidden" } },
                            React.createElement("div", { className: "ec-hscroll" },
                                React.createElement("div", { style: { minWidth: 760, background: "#7C3AED", padding: "9px 16px", display: "grid", gridTemplateColumns: "1fr 90px 110px 100px 1fr", gap: 12 } },
                                    React.createElement(DivSort, { label: "R\u00C9F\u00C9RENCE", sortKey: "ref", sort: sortGamme, onSort: onSortGamme }),
                                    React.createElement(DivSort, { label: "MARQUE", sortKey: "brand", sort: sortGamme, onSort: onSortGamme }),
                                    React.createElement(DivSort, { label: "DEMANDE R\u00C9SEAU", sortKey: "demandePct", sort: sortGamme, onSort: onSortGamme }),
                                    React.createElement(DivSort, { label: "PRIX RECOMMAND\u00C9", sortKey: "price", sort: sortGamme, onSort: onSortGamme }),
                                    React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase", letterSpacing: "0.5px" } }, "SOURCER")),
                                gPageRows.map((p, i) => React.createElement("div", { key: i, className: "ec-row-hover", style: { minWidth: 760, padding: "10px 16px", display: "grid", gridTemplateColumns: "1fr 90px 110px 100px 1fr", gap: 12, alignItems: "center", borderBottom: "1px solid #F5F5F5", background: i % 2 === 0 ? WHITE : "#FAFAFA" } },
                                    React.createElement("div", { style: { fontWeight: 700, fontSize: 12, letterSpacing: "0.2px" } }, p.ref),
                                    React.createElement(BrandBadge, { brand: p.brand }),
                                    React.createElement("span", { style: { background: "#F5F3FF", color: "#7C3AED", border: "1px solid #DDD6FE", borderRadius: 20, padding: "3px 9px", fontSize: 11, fontWeight: 800, textAlign: "center", whiteSpace: "nowrap" } },
                                        p.demandePct,
                                        "%"),
                                    React.createElement("span", { style: { fontSize: 12, fontWeight: 700 } },
                                        p.price,
                                        "\u20AC"),
                                    React.createElement(PlatformLinks, { query: p.ref, mini: true }))),
                                gFiltered.length === 0 && React.createElement("div", { style: { padding: "36px", textAlign: "center", color: "#ccc" } },
                                    React.createElement("div", { style: { fontSize: 30, marginBottom: 6 } }, "\uD83D\uDCED"),
                                    "Aucune r\u00E9f\u00E9rence trouv\u00E9e")),
                            React.createElement(Pagination, { page: gPageClamped, setPage: setGammePage, total: gFiltered.length })),
                        React.createElement("div", { style: { marginTop: 20 } }),
                        React.createElement(SectionTitle, { color: "#0891B2" },
                            "\uD83C\uDFA8 Couleurs manquantes par mod\u00E8le (",
                            COULEURS_MANQUANTES_PAR_MODELE.length,
                            ")"),
                        React.createElement(InfoBox, { icon: "\uD83C\uDFA8", color: "#0369A1", bg: "#EFF6FF", border: "#BFDBFE", short: React.createElement(React.Fragment, null,
                                React.createElement("b", null, "Bas\u00E9 sur notre historique"),
                                ", pas sur le r\u00E9seau \u00B7 couleurs d\u00E9j\u00E0 vendues/stock\u00E9es pour ce mod\u00E8le, absentes du stock actuel"), full: React.createElement(React.Fragment, null, "Pour chaque mod\u00E8le (marque + nom, hors couleur et capacit\u00E9), on regarde toutes les couleurs qu'on a d\u00E9j\u00E0 eues en stock ou d\u00E9j\u00E0 vendues par le pass\u00E9, et on compare \u00E0 ce qu'on a actuellement en stock. Une couleur \"manquante\" = une couleur qu'on sait vendre pour ce mod\u00E8le, mais qu'on n'a plus en ce moment. Ce n'est PAS une liste officielle des couleurs du fabricant (aucune source ne la donne) \u2014 uniquement ce que nos propres donn\u00E9es montrent. Les r\u00E9f\u00E9rences sans couleur identifiable dans le libell\u00E9 (ex. bundles, mod\u00E8les atypiques) sont exclues plut\u00F4t que devin\u00E9es.") }),
                        React.createElement(Card, { style: { padding: 0, overflow: "hidden" } },
                            React.createElement("div", { className: "ec-hscroll" },
                                React.createElement("div", { style: { minWidth: 640, background: "#0891B2", padding: "9px 16px", display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 } },
                                    React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase", letterSpacing: "0.5px" } }, "MOD\u00C8LE"),
                                    React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase", letterSpacing: "0.5px" } }, "EN STOCK ACTUELLEMENT"),
                                    React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase", letterSpacing: "0.5px" } }, "COULEUR(S) MANQUANTE(S)")),
                                COULEURS_MANQUANTES_PAR_MODELE.map((m, i) => React.createElement("div", { key: m.modele, className: "ec-row-hover", style: { minWidth: 640, padding: "10px 16px", display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, alignItems: "center", borderBottom: "1px solid #F5F5F5", background: i % 2 === 0 ? WHITE : "#FAFAFA" } },
                                    React.createElement("div", { style: { fontWeight: 700, fontSize: 12, letterSpacing: "0.2px" } }, m.modele),
                                    React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 4 } }, m.actuelles.map(c => React.createElement("span", { key: c, style: { background: "#ECFDF5", color: "#059669", border: "1px solid #BBF7D0", borderRadius: 20, padding: "2px 9px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" } }, c))),
                                    React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 4 } }, m.manquantes.map(c => React.createElement("span", { key: c, style: { background: "#FEF2F2", color: RED, border: "1px solid #FECACA", borderRadius: 20, padding: "2px 9px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" } }, c))))),
                                COULEURS_MANQUANTES_PAR_MODELE.length === 0 && React.createElement("div", { style: { padding: "36px", textAlign: "center", color: "#ccc" } },
                                    React.createElement("div", { style: { fontSize: 30, marginBottom: 6 } }, "\uD83D\uDCED"),
                                    "Aucun \u00E9cart de couleur d\u00E9tect\u00E9"))));
                })(),
                tab === "fournisseurs" && (() => {
                    // Données réelles issues des 3 fichiers fournisseurs reçus le 09/07 (cf. commentaire complet au-dessus
                    // de FOURNISSEURS_MEILLEURES_AFFAIRES) : téléphonie uniquement, tablettes exclues à la demande du
                    // manager. Rapprochement automatique par marque+modèle, prix HT, régimes de TVA affichés sans fusion.
                    // Refonte 09/07 (2e passe, demande manager "rentre le système fournisseur + logique beaucoup + propre,
                    // intuitif, facile à manier") : 3 vues distinctes accessibles par sous-onglets (une seule affichée à
                    // la fois au lieu des 3 tableaux empilés), badges Source/Grade/TVA séparés au lieu de texte concaténé,
                    // listes en cartes plutôt que tableaux à 10 colonnes.
                    // 3e passe 09/07 (ajout Recommerce + demande "rends encore + attractif" et "je veux vrmt savoir quel
                    // fournisseur est qui") : légende fournisseurs en tête d'onglet (SupplierLegend), badges source plus
                    // grands et cohérents partout, filtre comparatif étendu aux 3 fournisseurs.
                    const nModeles = new Set(FOURNISSEURS_COMPARATIF.map(p => p.brand + '|' + p.modele)).size;
                    const margesPositives = FOURNISSEURS_MEILLEURES_AFFAIRES.filter(d => d.margeEstimee > 0);
                    const margeMoyenne = margesPositives.length ? Math.round(margesPositives.reduce((s, d) => s + d.margeEstimee, 0) / margesPositives.length) : 0;
                    const offresParSource = FOURNISSEURS_COMPARATIF.reduce((a, p) => { a[p.source] = (a[p.source] || 0) + p.nOffres; return a; }, {});
                    // Répartition TVA classique / TVA marge (ajoutée 09/07, demande manager "faut que tu fasses la
                    // différence entre tva classique et tva sur marge, quitte à faire deux catégories distinctes") :
                    // comptée en nombre d'OFFRES (colonne nOffres, pas en nombre de lignes) sur tout le comparatif.
                    const offresTvaClassique = FOURNISSEURS_COMPARATIF.filter(p => tvaCategorieFromGradeTva(p.gradeTva) === "TVA classique").reduce((s, p) => s + p.nOffres, 0);
                    const offresTvaMarge = FOURNISSEURS_COMPARATIF.filter(p => tvaCategorieFromGradeTva(p.gradeTva) === "TVA marge").reduce((s, p) => s + p.nOffres, 0);
                    // Meilleures affaires SÉPARÉES par régime de TVA (demande manager 09/07 "meilleur affaire tva
                    // classique meilleur affaire tva sur marge") : 2 classements indépendants, chacun calculé UNIQUEMENT
                    // sur les offres de son régime (pas juste un badge sur une liste commune).
                    const affairesClassiqueFiltered = FOURNISSEURS_AFFAIRES_CLASSIQUE.filter(d => !fournAffairesSearch.trim() || `${d.brand} ${d.modele}`.toLowerCase().includes(fournAffairesSearch.trim().toLowerCase()));
                    const affairesMargeFiltered = FOURNISSEURS_AFFAIRES_MARGE.filter(d => !fournAffairesSearch.trim() || `${d.brand} ${d.modele}`.toLowerCase().includes(fournAffairesSearch.trim().toLowerCase()));
                    const gammeFiltered = FOURNISSEURS_GAMME_MANQUANTE.filter(g => !fournGammeSearch.trim() || g.ref.toLowerCase().includes(fournGammeSearch.trim().toLowerCase()));
                    // Comparatif détaillé : 2 tableaux distincts (classique / marge), chacun filtré par source + recherche
                    // mais plus par un filtre TVA à bascule (demande manager "faire des tableaux où on différencie").
                    const compBase = FOURNISSEURS_COMPARATIF.filter(p => (fournSourceF === "TOUS" || p.source === fournSourceF) && (!fournSearch.trim() || `${p.brand} ${p.modele}`.toLowerCase().includes(fournSearch.trim().toLowerCase())));
                    const compFilteredClassique = sortRows(compBase.filter(p => tvaCategorieFromGradeTva(p.gradeTva) === "TVA classique"), sortFourn.key, sortFourn.dir);
                    const compFilteredMarge = sortRows(compBase.filter(p => tvaCategorieFromGradeTva(p.gradeTva) === "TVA marge"), sortFourn.key, sortFourn.dir);
                    const fPageClamped = Math.min(Math.max(1, fournPage), Math.max(1, Math.ceil(compFilteredClassique.length / PAGE_SIZE)));
                    const fPageRows = compFilteredClassique.slice((fPageClamped - 1) * PAGE_SIZE, fPageClamped * PAGE_SIZE);
                    const fPageClampedMarge = Math.min(Math.max(1, fournPageMarge), Math.max(1, Math.ceil(compFilteredMarge.length / PAGE_SIZE)));
                    const fPageRowsMarge = compFilteredMarge.slice((fPageClampedMarge - 1) * PAGE_SIZE, fPageClampedMarge * PAGE_SIZE);
                    // Écart de prix TVA classique vs TVA marge par modèle (répond à "qui calcule les différences ?" :
                    // ce calcul, fait automatiquement ici à partir des offres réelles — cf. commentaire complet au-dessus
                    // de la constante FOURNISSEURS_ECART_TVA).
                    const ecartFiltered = FOURNISSEURS_ECART_TVA.filter(e => !fournSearch.trim() || `${e.brand} ${e.modele}`.toLowerCase().includes(fournSearch.trim().toLowerCase()));
                    // Vue "Stock par fournisseur" : catalogue CIBLÉ (nos modèles déjà vendus uniquement, cf. commentaire
                    // sur FOURNISSEURS_STOCK_COMPLET) d'UN SEUL fournisseur sélectionné, filtrable par grade + régime
                    // TVA (catégorie à part, cf. commentaire ci-dessus) + recherche marque/modèle.
                    const stockSourceRows = FOURNISSEURS_STOCK_COMPLET.filter(r => FOURN_STOCK_SOURCE_MAP[r.s] === fournStockSource);
                    const stockGrades = Array.from(new Set(stockSourceRows.map(r => (r.g || "—").split(" | ")[0]))).sort();
                    const stockFilteredPre = stockSourceRows.filter(r => (fournStockGrade === "TOUS" || (r.g || "").split(" | ")[0] === fournStockGrade) &&
                        (fournStockTva === "TOUS" || tvaCategorieFromGradeTva(r.g) === fournStockTva) &&
                        (!fournStockSearch.trim() || `${r.b} ${r.m}`.toLowerCase().includes(fournStockSearch.trim().toLowerCase())));
                    const stockFiltered = sortRows(stockFilteredPre.map(r => ({ brand: r.b, modele: r.m, stockage: r.st, couleur: r.c, gradeTva: r.g, prixHt: r.p, stock: r.q })), sortFournStock.key, sortFournStock.dir);
                    const sPageClamped = Math.min(Math.max(1, fournStockPage), Math.max(1, Math.ceil(stockFiltered.length / PAGE_SIZE)));
                    const sPageRows = stockFiltered.slice((sPageClamped - 1) * PAGE_SIZE, sPageClamped * PAGE_SIZE);
                    const stockTotalDispo = stockFilteredPre.reduce((s, r) => s + (typeof r.q === "number" ? r.q : 0), 0);
                    // Vue "Résumé & priorités" (ajoutée 09/07, demande manager "rajoute aussi un résumé et ce qu'il nous
                    // faut dans l'application") : synthèse en un coup d'œil + liste d'achats prioritaires fusionnant les
                    // meilleures affaires (marge la plus intéressante) et la gamme manquante retrouvée (demande réseau la
                    // plus forte), classées ensemble par ordre d'intérêt décroissant (marge € pour les 1ères, % demande
                    // pour les 2e, non directement comparables entre eux : présentées côte à côte, pas fusionnées en un
                    // seul score commun pour ne pas fabriquer une pondération arbitraire).
                    // Priorités séparées par régime de TVA (demande manager 09/07 "je veux dans le résumé et priorité
                    // fournisseur [la différence tva classique/marge], quitte à rajouter des tableaux") : au lieu d'une
                    // seule liste "meilleures marges" tous régimes confondus, 2 listes indépendantes + un aperçu des plus
                    // gros écarts entre régimes, cohérent avec la vue Comparatif détaillé.
                    const topAffairesClassique = FOURNISSEURS_AFFAIRES_CLASSIQUE.slice(0, 5);
                    const topAffairesMarge = FOURNISSEURS_AFFAIRES_MARGE.slice(0, 5);
                    const topEcarts = FOURNISSEURS_ECART_TVA.slice(0, 5);
                    const topGamme = FOURNISSEURS_GAMME_MANQUANTE.slice(0, 6);
                    const meilleureSourceNom = Object.entries(offresParSource).sort((a, b) => b[1] - a[1])[0];
                    const VIEWS = [
                        { id: "resume", icon: "🧭", label: "Résumé & priorités", count: null, color: "#DC2626" },
                        { id: "affaires", icon: "💎", label: "Meilleures affaires", count: FOURNISSEURS_AFFAIRES_CLASSIQUE.length + FOURNISSEURS_AFFAIRES_MARGE.length, color: "#059669" },
                        { id: "gamme", icon: "🧩", label: "Gamme manquante", count: FOURNISSEURS_GAMME_MANQUANTE.length, color: "#7C3AED" },
                        { id: "comparatif", icon: "📋", label: "Comparatif détaillé", count: FOURNISSEURS_COMPARATIF.length, color: "#D97706" },
                        { id: "stock", icon: "📦", label: "Stock par fournisseur", count: FOURNISSEURS_STOCK_COMPLET.length, color: "#0891B2" },
                    ];
                    return React.createElement("div", null,
                        React.createElement(InfoBox, { icon: "\uD83C\uDFED", color: "#0891B2", bg: "#ECFEFF", border: "#A5F3FC", short: React.createElement(React.Fragment, null,
                                React.createElement("b", null, "Dipli, Foxway & Recommerce"),
                                " \u00B7 comparatif prix par grade, t\u00E9l\u00E9phonie uniquement (tablettes exclues)"), full: React.createElement(React.Fragment, null,
                                "Sources r\u00E9elles : \"Export_finder_products\" (Dipli, 425 lignes t\u00E9l\u00E9phonie retenues), \"allpricelists\" (Foxway, 4345 lignes t\u00E9l\u00E9phonie retenues, r\u00E9gimes classique + marge) et \"Stock_Unitaire_Premium_TVASM_et_HT\" (Recommerce, 294 lignes t\u00E9l\u00E9phonie retenues). Rapprochement automatique par marque+mod\u00E8le (texte) : fiable sur le nom du mod\u00E8le, mais \u00C0 V\u00C9RIFIER au cas par cas avant commande (grade r\u00E9el, \u00E9tat, couleur). Grades non convertis entre fournisseurs : Dipli = Grade A/B/C/Mixte/Neuf, Foxway = Grade A+/A/AB/B/BC/C+/C/Swap/Brand New + \u00E9tat de fonctionnement s\u00E9par\u00E9, Recommerce = Grade A (Premium)/B (Eco) uniquement. ",
                                React.createElement("b", null, "R\u00E9gime de TVA"),
                                " : \"TVA classique\" \u2192 la TVA s'ajoute en principe en plus du prix HT affich\u00E9 mais reste r\u00E9cup\u00E9rable si EasyCash y est assujetti ; \"TVA marge\" (r\u00E9gime de la marge, biens d'occasion) \u2192 la TVA n'est calcul\u00E9e que sur la marge d\u00E9gag\u00E9e \u00E0 la revente, le prix HT affich\u00E9 est donc a priori d\u00E9j\u00E0 le montant total pay\u00E9 \u00E0 l'achat. Explication g\u00E9n\u00E9rale, pas un conseil fiscal personnalis\u00E9 \u2014 \u00E0 confirmer avec un comptable.") }),
                        React.createElement(SupplierLegend, { counts: offresParSource, onPick: s => { setFournStockSource(s); setFournStockGrade("TOUS"); setFournStockSearch(""); setFournStockPage(1); setFournView("stock"); } }),
                        React.createElement("div", { className: "grid-4", style: { marginBottom: 16 } },
                            React.createElement(KPI, { small: true, icon: "\uD83D\uDCF1", label: "Mod\u00E8les compar\u00E9s", value: nModeles, sub: "Nos mod\u00E8les \u00E0 forte rotation, avec correspondance fournisseur", color: "#0891B2" }),
                            React.createElement(KPI, { small: true, icon: "\uD83D\uDC8E", label: "Meilleures affaires", value: FOURNISSEURS_MEILLEURES_AFFAIRES.length, sub: `Marge moyenne estimée : ${margeMoyenne}€`, color: "#059669" }),
                            React.createElement(KPI, { small: true, icon: "\uD83E\uDDE9", label: "Gamme manquante trouv\u00E9e", value: `${FOURNISSEURS_GAMME_MANQUANTE.length} / 77`, sub: "R\u00E9f\u00E9rences du r\u00E9seau retrouv\u00E9es chez un fournisseur", color: "#7C3AED" }),
                            React.createElement(KPI, { small: true, icon: "\uD83D\uDCCB", label: "Offres compar\u00E9es", value: FOURNISSEURS_COMPARATIF.length, sub: "Combinaisons mod\u00E8le \u00D7 grade \u00D7 fournisseur", color: "#D97706" })),
                        React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 } }, VIEWS.map(v => React.createElement("button", { key: v.id, onClick: () => setFournView(v.id), style: { background: fournView === v.id ? v.color : WHITE, color: fournView === v.id ? WHITE : "#444", border: `1.5px solid ${fournView === v.id ? v.color : "#E5E7EB"}`, borderRadius: 24, padding: "9px 18px", fontWeight: 800, fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", gap: 7, transition: "all .15s" } },
                            React.createElement("span", null, v.icon),
                            v.label,
                            v.count != null && React.createElement("span", { style: { background: fournView === v.id ? "rgba(255,255,255,0.25)" : "#F0F0F0", color: fournView === v.id ? WHITE : "#888", borderRadius: 20, padding: "1px 8px", fontSize: 11, fontWeight: 800 } }, v.count)))),
                        fournView === "resume" && React.createElement(React.Fragment, null,
                            React.createElement(Card, { style: { borderLeft: "5px solid #DC2626", marginBottom: 12 } },
                                React.createElement(SectionTitle, { color: "#DC2626" }, "\uD83E\uDDED R\u00E9sum\u00E9 \u2014 ce qu'il nous faut"),
                                React.createElement("div", { style: { fontSize: 12.5, color: "#444", lineHeight: 1.7, marginBottom: 4 } },
                                    "Sur ",
                                    nModeles,
                                    " de nos mod\u00E8les \u00E0 forte rotation, ",
                                    FOURNISSEURS_COMPARATIF.length,
                                    " offres ont \u00E9t\u00E9 retrouv\u00E9es chez ",
                                    SOURCE_LABEL.DIPLI,
                                    ", ",
                                    SOURCE_LABEL.FOXWAY,
                                    " et ",
                                    SOURCE_LABEL.RECOMMERCE,
                                    meilleureSourceNom && React.createElement(React.Fragment, null,
                                        " \u2014 ",
                                        React.createElement("b", { style: { color: SOURCE_C[meilleureSourceNom[0]] } }, SOURCE_LABEL[meilleureSourceNom[0]]),
                                        " est celui qui couvre le plus d'offres (",
                                        meilleureSourceNom[1],
                                        ")"),
                                    ".",
                                    " ",
                                    "Sur ces offres, ",
                                    React.createElement("b", null,
                                        offresTvaClassique,
                                        " sont en TVA classique"),
                                    " (TVA en principe r\u00E9cup\u00E9rable en plus du prix HT) et ",
                                    React.createElement("b", null,
                                        offresTvaMarge,
                                        " en TVA sur marge"),
                                    " (r\u00E9gime de la marge, le prix HT affich\u00E9 est d\u00E9j\u00E0 le montant total pay\u00E9 \u00E0 l'achat) \u2014 \u00E0 bien distinguer avant toute commande, cf. explication compl\u00E8te dans le bandeau ci-dessus.",
                                    " ",
                                    "Parmi elles, ",
                                    React.createElement("b", null,
                                        FOURNISSEURS_MEILLEURES_AFFAIRES.length,
                                        " mod\u00E8les"),
                                    " ressortent avec une bonne affaire en grade quasi-neuf (marge moyenne estim\u00E9e ",
                                    React.createElement("b", { style: { color: "#059669" } },
                                        margeMoyenne,
                                        "\u20AC"),
                                    "), et ",
                                    React.createElement("b", null,
                                        FOURNISSEURS_GAMME_MANQUANTE.length,
                                        " des 77 r\u00E9f\u00E9rences manquantes"),
                                    " de la gamme r\u00E9seau ont \u00E9t\u00E9 retrouv\u00E9es chez au moins un des 3 fournisseurs.")),
                            React.createElement("div", { className: "grid-4", style: { marginBottom: 16 } },
                                React.createElement(KPI, { small: true, icon: "\uD83E\uDDFE", label: "Offres TVA classique", value: offresTvaClassique, sub: "TVA en + du prix HT, r\u00E9cup\u00E9rable", color: "#334155" }),
                                React.createElement(KPI, { small: true, icon: "\uD83D\uDCCE", label: "Offres TVA sur marge", value: offresTvaMarge, sub: "Prix HT = montant total d\u00E9j\u00E0 pay\u00E9", color: "#0F766E" }),
                                React.createElement(KPI, { small: true, icon: "\uD83D\uDC8E", label: "Marge moyenne (bonnes affaires)", value: `${margeMoyenne}€`, sub: `Sur ${FOURNISSEURS_MEILLEURES_AFFAIRES.length} modèles en grade quasi-neuf`, color: "#059669" }),
                                React.createElement(KPI, { small: true, icon: "\uD83E\uDDE9", label: "Gamme r\u00E9seau couverte", value: `${FOURNISSEURS_GAMME_MANQUANTE.length} / 77`, sub: "R\u00E9f\u00E9rences manquantes retrouv\u00E9es chez un fournisseur", color: "#7C3AED" })),
                            React.createElement(Card, { style: { borderLeft: "5px solid #DC2626", marginBottom: 16 } },
                                React.createElement(SectionTitle, { color: "#DC2626" }, "\uD83C\uDFAF Priorit\u00E9s d'achat recommand\u00E9es"),
                                React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 12 } }, "S\u00E9lection combin\u00E9e : les meilleures affaires \u2014 s\u00E9par\u00E9es par r\u00E9gime de TVA, cf. onglet \"Meilleures affaires\" \u2014 et les r\u00E9f\u00E9rences de gamme manquante les + demand\u00E9es par le r\u00E9seau et retrouv\u00E9es chez un fournisseur. 3 logiques diff\u00E9rentes, non fusionn\u00E9es en un score unique \u2014 pr\u00E9sent\u00E9es c\u00F4te \u00E0 c\u00F4te pour ne rien fabriquer."),
                                React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 } },
                                    React.createElement("div", null,
                                        React.createElement("div", { style: { fontSize: 11, fontWeight: 800, color: "#334155", textTransform: "uppercase", letterSpacing: "0.4px", marginBottom: 8 } }, "\uD83E\uDDFE Meilleures marges \u2014 TVA classique"),
                                        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } },
                                            topAffairesClassique.map((d, i) => React.createElement("div", { key: i, style: { padding: "9px 12px", borderRadius: 9, background: "#F8FAFC", borderLeft: `3px solid ${SOURCE_C[d.source]}` } },
                                                React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 } },
                                                    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, minWidth: 0 } },
                                                        React.createElement(BrandBadge, { brand: d.brand }),
                                                        React.createElement("span", { style: { fontWeight: 800, fontSize: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, d.modele)),
                                                    React.createElement("span", { style: { fontWeight: 900, fontSize: 13, color: "#334155", whiteSpace: "nowrap" } },
                                                        "+",
                                                        d.margeEstimee,
                                                        "\u20AC")),
                                                React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, marginTop: 5, flexWrap: "wrap" } },
                                                    React.createElement(SourceBadge, { source: d.source }),
                                                    React.createElement("span", { style: { fontSize: 10.5, color: "#888" } },
                                                        d.prixFournisseur,
                                                        "\u20AC HT \u00B7 ",
                                                        d.stockDispo,
                                                        " en stock")))),
                                            topAffairesClassique.length === 0 && React.createElement("div", { style: { fontSize: 11, color: "#ccc", padding: "12px 0" } }, "Aucune donn\u00E9e"))),
                                    React.createElement("div", null,
                                        React.createElement("div", { style: { fontSize: 11, fontWeight: 800, color: "#0F766E", textTransform: "uppercase", letterSpacing: "0.4px", marginBottom: 8 } }, "\uD83D\uDCCE Meilleures marges \u2014 TVA sur marge"),
                                        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } },
                                            topAffairesMarge.map((d, i) => React.createElement("div", { key: i, style: { padding: "9px 12px", borderRadius: 9, background: "#F0FDFA", borderLeft: `3px solid ${SOURCE_C[d.source]}` } },
                                                React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 } },
                                                    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, minWidth: 0 } },
                                                        React.createElement(BrandBadge, { brand: d.brand }),
                                                        React.createElement("span", { style: { fontWeight: 800, fontSize: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, d.modele)),
                                                    React.createElement("span", { style: { fontWeight: 900, fontSize: 13, color: "#0F766E", whiteSpace: "nowrap" } },
                                                        "+",
                                                        d.margeEstimee,
                                                        "\u20AC")),
                                                React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, marginTop: 5, flexWrap: "wrap" } },
                                                    React.createElement(SourceBadge, { source: d.source }),
                                                    React.createElement("span", { style: { fontSize: 10.5, color: "#888" } },
                                                        d.prixFournisseur,
                                                        "\u20AC HT \u00B7 ",
                                                        d.stockDispo,
                                                        " en stock")))),
                                            topAffairesMarge.length === 0 && React.createElement("div", { style: { fontSize: 11, color: "#ccc", padding: "12px 0" } }, "Aucune donn\u00E9e"))),
                                    React.createElement("div", null,
                                        React.createElement("div", { style: { fontSize: 11, fontWeight: 800, color: "#7C3AED", textTransform: "uppercase", letterSpacing: "0.4px", marginBottom: 8 } }, "\uD83E\uDDE9 Gamme manquante la + demand\u00E9e"),
                                        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } }, topGamme.map((g, i) => {
                                            const cands = [{ source: "DIPLI", prix: g.prixDipli }, { source: "FOXWAY", prix: g.prixFoxway }, { source: "RECOMMERCE", prix: g.prixRecommerce }].filter(c => c.prix != null).sort((a, b) => a.prix - b.prix);
                                            const meilleur = cands[0];
                                            return React.createElement("div", { key: i, style: { padding: "9px 12px", borderRadius: 9, background: "#FAFAFA", borderLeft: `3px solid ${meilleur ? SOURCE_C[meilleur.source] : "#eee"}` } },
                                                React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 } },
                                                    React.createElement("span", { style: { fontWeight: 800, fontSize: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, g.ref),
                                                    React.createElement("span", { style: { fontWeight: 900, fontSize: 13, color: "#7C3AED", whiteSpace: "nowrap" } },
                                                        g.demandePct,
                                                        "%")),
                                                React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, marginTop: 5, flexWrap: "wrap" } }, meilleur ? React.createElement(React.Fragment, null,
                                                    React.createElement(SourceBadge, { source: meilleur.source }),
                                                    React.createElement("span", { style: { fontSize: 10.5, color: "#888" } },
                                                        meilleur.prix,
                                                        "\u20AC HT")) : React.createElement("span", { style: { fontSize: 10.5, color: "#ccc" } }, "Non trouv\u00E9")));
                                        }))))),
                            React.createElement(Card, { style: { borderLeft: "5px solid #DC2626" } },
                                React.createElement(SectionTitle, { color: "#DC2626" }, "\uD83D\uDCD0 Plus gros \u00E9carts TVA classique vs TVA marge"),
                                React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 12 } },
                                    "Top 5 des mod\u00E8les o\u00F9 les 2 r\u00E9gimes existent chez au moins un fournisseur, tri\u00E9s par \u00E9cart absolu d\u00E9croissant. Liste compl\u00E8te (",
                                    FOURNISSEURS_ECART_TVA.length,
                                    " mod\u00E8les) dans l'onglet \"Comparatif d\u00E9taill\u00E9\"."),
                                React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } },
                                    topEcarts.map((e, i) => React.createElement("div", { key: i, style: { display: "grid", gridTemplateColumns: "1.3fr 1.2fr 1.2fr 110px", gap: 12, alignItems: "center", padding: "9px 12px", borderRadius: 9, background: i % 2 === 0 ? "#FAFAFA" : WHITE } },
                                        React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6 } },
                                            React.createElement(BrandBadge, { brand: e.brand }),
                                            React.createElement("span", { style: { fontWeight: 800, fontSize: 12 } }, e.modele)),
                                        React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" } },
                                            React.createElement(SourceBadge, { source: e.sourceClassique }),
                                            React.createElement("span", { style: { fontWeight: 800, fontSize: 12 } },
                                                e.prixClassique,
                                                "\u20AC")),
                                        React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" } },
                                            React.createElement(SourceBadge, { source: e.sourceMarge }),
                                            React.createElement("span", { style: { fontWeight: 800, fontSize: 12 } },
                                                e.prixMarge,
                                                "\u20AC")),
                                        React.createElement("div", null,
                                            React.createElement("div", { style: { fontWeight: 900, fontSize: 13, color: e.ecart > 0 ? "#0F766E" : "#334155" } },
                                                e.ecart > 0 ? "+" : "",
                                                e.ecart,
                                                "\u20AC"),
                                            React.createElement("div", { style: { fontSize: 9, color: "#aaa" } },
                                                e.moinsCher,
                                                " moins cher")))),
                                    topEcarts.length === 0 && React.createElement("div", { style: { fontSize: 11, color: "#ccc", padding: "12px 0" } }, "Aucune donn\u00E9e")))),
                        fournView === "affaires" && React.createElement(Card, { style: { borderLeft: "5px solid #059669" } },
                            React.createElement(SectionTitle, { color: "#059669" }, "\uD83D\uDC8E Meilleures affaires \u00B7 grade quasi-neuf, s\u00E9par\u00E9es par r\u00E9gime de TVA"),
                            React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 12 } }, "Pour chaque r\u00E9gime, meilleur prix fournisseur en grade proche du neuf (Grade A/A+ Foxway, Grade A/Neuf Dipli, Grade A Recommerce) calcul\u00E9 s\u00E9par\u00E9ment, compar\u00E9 \u00E0 notre prix de vente moyen historique. Tri\u00E9es par marge estim\u00E9e d\u00E9croissante \u00B7 marge \u00E0 titre indicatif, \u00E0 confirmer (grade r\u00E9el, TVA, frais)."),
                            React.createElement("input", { value: fournAffairesSearch, onChange: e => setFournAffairesSearch(e.target.value), placeholder: "\uD83D\uDD0D Marque, mod\u00E8le\u2026", style: { border: "1px solid #E5E7EB", borderRadius: 24, padding: "7px 14px", fontSize: 13, outline: "none", width: "100%", maxWidth: 320, marginBottom: 16, display: "block" } }),
                            React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 } }, [
                                { rows: affairesClassiqueFiltered, label: "🧾 Meilleure affaire — TVA classique", accent: "#334155", bg: "#F8FAFC", key: "classique" },
                                { rows: affairesMargeFiltered, label: "📎 Meilleure affaire — TVA sur marge", accent: "#0F766E", bg: "#F0FDFA", key: "marge" },
                            ].map(col => React.createElement("div", { key: col.key },
                                React.createElement("div", { style: { fontSize: 12, fontWeight: 800, color: col.accent, marginBottom: 9, paddingBottom: 7, borderBottom: `2px solid ${col.accent}33` } },
                                    col.label,
                                    " ",
                                    React.createElement("span", { style: { fontWeight: 700, color: "#999" } },
                                        "(",
                                        col.rows.length,
                                        ")")),
                                React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } },
                                    col.rows.map((d, i) => React.createElement("div", { key: i, className: "ec-row-hover", style: { padding: "9px 12px", borderRadius: 9, borderLeft: `3px solid ${SOURCE_C[d.source] || "#ddd"}`, background: d.margeEstimee >= 50 ? col.bg : (i % 2 === 0 ? "#FAFAFA" : WHITE) } },
                                        React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 } },
                                            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, minWidth: 0 } },
                                                React.createElement(BrandBadge, { brand: d.brand }),
                                                React.createElement("span", { style: { fontWeight: 800, fontSize: 12.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, d.modele)),
                                            React.createElement("span", { style: { fontWeight: 900, fontSize: 14, color: d.margeEstimee >= 0 ? col.accent : RED, whiteSpace: "nowrap" } },
                                                d.margeEstimee >= 0 ? "+" : "",
                                                d.margeEstimee,
                                                "\u20AC")),
                                        React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, marginTop: 5, flexWrap: "wrap" } },
                                            React.createElement(SourceBadge, { source: d.source }),
                                            React.createElement("span", { style: { fontWeight: 800, fontSize: 12 } },
                                                d.prixFournisseur,
                                                "\u20AC"),
                                            React.createElement(FournGradeTva, { gradeTva: d.gradeTva })),
                                        React.createElement("div", { style: { fontSize: 9.5, color: "#aaa", marginTop: 4 } },
                                            "PV moyen nous : ",
                                            d.prixVenteMoyen,
                                            "\u20AC \u00B7 ",
                                            d.couleurs,
                                            " \u00B7 stock ",
                                            d.stockDispo))),
                                    col.rows.length === 0 && React.createElement("div", { style: { padding: "24px", textAlign: "center", color: "#ccc" } },
                                        React.createElement("div", { style: { fontSize: 24, marginBottom: 4 } }, "\uD83D\uDCED"),
                                        "Aucun r\u00E9sultat")))))),
                        fournView === "gamme" && React.createElement(Card, { style: { borderLeft: "5px solid #7C3AED" } },
                            React.createElement(SectionTitle, { color: "#7C3AED" }, "\uD83E\uDDE9 Gamme manquante \u00B7 r\u00E9f\u00E9rences retrouv\u00E9es chez un fournisseur"),
                            React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 12 } },
                                "Parmi nos 77 r\u00E9f\u00E9rences manquantes du r\u00E9seau (rapport Kyklos du ",
                                GAMME_DATE_RAPPORT,
                                ", onglet \"Gamme manquante\"), tri\u00E9es par demande r\u00E9seau d\u00E9croissante \u00B7 correspondance m\u00EAme mod\u00E8le + m\u00EAme stockage, couleur non garantie identique \u00B7 compar\u00E9 sur les 3 fournisseurs."),
                            React.createElement("input", { value: fournGammeSearch, onChange: e => setFournGammeSearch(e.target.value), placeholder: "\uD83D\uDD0D R\u00E9f\u00E9rence\u2026", style: { border: "1px solid #E5E7EB", borderRadius: 24, padding: "7px 14px", fontSize: 13, outline: "none", width: "100%", maxWidth: 320, marginBottom: 14, display: "block" } }),
                            React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } },
                                gammeFiltered.map((g, i) => {
                                    const candidats = [
                                        { source: "DIPLI", prix: g.prixDipli, grade: g.gradeDipli },
                                        { source: "FOXWAY", prix: g.prixFoxway, grade: g.gradeFoxway },
                                        { source: "RECOMMERCE", prix: g.prixRecommerce, grade: g.gradeRecommerce },
                                    ].filter(c => c.prix != null).sort((a, b) => a.prix - b.prix);
                                    const meilleur = candidats[0];
                                    const autres = candidats.slice(1);
                                    return React.createElement("div", { key: i, className: "ec-row-hover", style: { display: "grid", gridTemplateColumns: "60px 1.6fr 110px 1.2fr", gap: 14, alignItems: "center", padding: "11px 14px", borderRadius: 10, borderLeft: meilleur ? `4px solid ${SOURCE_C[meilleur.source]}` : "4px solid #eee", background: i % 2 === 0 ? "#FAFAFA" : WHITE } },
                                        React.createElement("span", { style: { background: "#F5F3FF", color: "#7C3AED", border: "1px solid #DDD6FE", borderRadius: 20, padding: "3px 8px", fontSize: 10.5, fontWeight: 800, textAlign: "center" } },
                                            g.demandePct,
                                            "%"),
                                        React.createElement("div", null,
                                            React.createElement("div", { style: { fontWeight: 800, fontSize: 12.5 } }, g.ref),
                                            React.createElement("div", { style: { fontSize: 10, color: "#888", marginTop: 2 } },
                                                "Prix de vente cible : ",
                                                g.prixVenteCible,
                                                "\u20AC")),
                                        React.createElement("div", { style: { textAlign: "center" } }, meilleur ? React.createElement(React.Fragment, null,
                                            React.createElement(SourceBadge, { source: meilleur.source, big: true }),
                                            React.createElement("div", { style: { fontWeight: 900, fontSize: 15, marginTop: 4 } },
                                                meilleur.prix,
                                                "\u20AC")) : React.createElement("span", { style: { fontSize: 11, color: "#ccc" } }, "Non trouv\u00E9")),
                                        React.createElement("div", null,
                                            meilleur && React.createElement(FournGradeTva, { gradeTva: meilleur.grade }),
                                            autres.map(a => React.createElement("div", { key: a.source, style: { fontSize: 10, color: "#aaa", marginTop: 4 } },
                                                "Aussi chez ",
                                                React.createElement("b", { style: { color: SOURCE_C[a.source] } }, SOURCE_LABEL[a.source]),
                                                " : ",
                                                a.prix,
                                                "\u20AC"))));
                                }),
                                gammeFiltered.length === 0 && React.createElement("div", { style: { padding: "36px", textAlign: "center", color: "#ccc" } },
                                    React.createElement("div", { style: { fontSize: 30, marginBottom: 6 } }, "\uD83D\uDCED"),
                                    "Aucun r\u00E9sultat"))),
                        fournView === "comparatif" && React.createElement(React.Fragment, null,
                            React.createElement(Card, { style: { marginBottom: 12, padding: "12px 16px" } },
                                React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" } },
                                    React.createElement("input", { value: fournSearch, onChange: e => { setFournSearch(e.target.value); setFournPage(1); setFournPageMarge(1); }, placeholder: "\uD83D\uDD0D Marque, mod\u00E8le\u2026", style: { border: "1px solid #E5E7EB", borderRadius: 24, padding: "7px 14px", fontSize: 13, outline: "none", flex: 1, minWidth: 180 } }),
                                    React.createElement("div", { style: { display: "flex", gap: 5, flexWrap: "wrap" } }, ["TOUS", "DIPLI", "FOXWAY", "RECOMMERCE"].map(s => React.createElement("button", { key: s, onClick: () => { setFournSourceF(s); setFournPage(1); setFournPageMarge(1); }, style: { background: fournSourceF === s ? (s === "TOUS" ? RED : SOURCE_C[s]) : "#F0F0F0", color: fournSourceF === s ? WHITE : "#666", border: "none", borderRadius: 20, padding: "6px 11px", fontSize: 11, fontWeight: 700, cursor: "pointer" } }, s === "TOUS" ? "TOUS" : SOURCE_LABEL[s]))),
                                    React.createElement("span", { style: { fontSize: 12, color: "#888", fontWeight: 600, marginLeft: "auto" } },
                                        compFilteredClassique.length + compFilteredMarge.length,
                                        " offre(s)"))),
                            React.createElement(Card, { style: { marginBottom: 16, borderLeft: "5px solid #DC2626" } },
                                React.createElement(SectionTitle, { color: "#DC2626" }, "\uD83D\uDCD0 \u00C9cart de prix entre r\u00E9gimes de TVA, par mod\u00E8le"),
                                React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 12 } }, "Pour les mod\u00E8les o\u00F9 les 2 r\u00E9gimes existent chez au moins un fournisseur : \u00E9cart entre le meilleur prix HT en TVA classique et le meilleur prix HT en TVA sur marge \u2014 calcul\u00E9 ici automatiquement \u00E0 partir des offres r\u00E9elles. Ce n'est PAS un calcul fiscal (bases de TVA diff\u00E9rentes entre les 2 r\u00E9gimes, cf. bandeau d'explication en t\u00EAte d'onglet) : juste un \u00E9cart de prix HT affich\u00E9, \u00E0 v\u00E9rifier avec un comptable."),
                                React.createElement("div", { className: "ec-hscroll" },
                                    React.createElement("div", { style: { minWidth: 820, background: "#1A1A1A", padding: "9px 16px", display: "grid", gridTemplateColumns: "80px 1.1fr 1.2fr 1.2fr 110px", gap: 10 } },
                                        React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase" } }, "MARQUE"),
                                        React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase" } }, "MOD\u00C8LE"),
                                        React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase" } }, "\uD83E\uDDFE TVA CLASSIQUE"),
                                        React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase" } }, "\uD83D\uDCCE TVA MARGE"),
                                        React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase" } }, "\u00C9CART")),
                                    ecartFiltered.slice(0, 30).map((e, i) => React.createElement("div", { key: i, className: "ec-row-hover", style: { minWidth: 820, padding: "8px 16px", display: "grid", gridTemplateColumns: "80px 1.1fr 1.2fr 1.2fr 110px", gap: 10, alignItems: "center", borderBottom: "1px solid #F5F5F5", background: i % 2 === 0 ? WHITE : "#FAFAFA" } },
                                        React.createElement(BrandBadge, { brand: e.brand }),
                                        React.createElement("span", { style: { fontWeight: 700, fontSize: 12 } }, e.modele),
                                        React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" } },
                                            React.createElement(SourceBadge, { source: e.sourceClassique }),
                                            React.createElement("span", { style: { fontWeight: 800, fontSize: 12 } },
                                                e.prixClassique,
                                                "\u20AC"),
                                            React.createElement("span", { style: { fontSize: 9.5, color: "#aaa" } }, e.gradeClassique)),
                                        React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" } },
                                            React.createElement(SourceBadge, { source: e.sourceMarge }),
                                            React.createElement("span", { style: { fontWeight: 800, fontSize: 12 } },
                                                e.prixMarge,
                                                "\u20AC"),
                                            React.createElement("span", { style: { fontSize: 9.5, color: "#aaa" } }, e.gradeMarge)),
                                        React.createElement("div", null,
                                            React.createElement("div", { style: { fontWeight: 900, fontSize: 13, color: e.ecart > 0 ? "#0F766E" : e.ecart < 0 ? "#334155" : "#999" } },
                                                e.ecart > 0 ? "+" : "",
                                                e.ecart,
                                                "\u20AC"),
                                            React.createElement("div", { style: { fontSize: 9, color: "#aaa" } },
                                                e.moinsCher,
                                                " moins cher")))),
                                    ecartFiltered.length === 0 && React.createElement("div", { style: { padding: "24px", textAlign: "center", color: "#ccc" } },
                                        React.createElement("div", { style: { fontSize: 24, marginBottom: 4 } }, "\uD83D\uDCED"),
                                        "Aucun r\u00E9sultat")),
                                ecartFiltered.length > 30 && React.createElement("div", { style: { fontSize: 10.5, color: "#aaa", marginTop: 8, textAlign: "center" } },
                                    ecartFiltered.length - 30,
                                    " autre(s) mod\u00E8le(s) avec \u00E9cart calcul\u00E9, non affich\u00E9(s) \u2014 affinez la recherche pour les voir.")),
                            [
                                { key: "classique", label: "🧾 Offres en TVA classique", accent: "#334155", rows: fPageRows, total: compFilteredClassique.length, page: fPageClamped, setPage: setFournPage },
                                { key: "marge", label: "📎 Offres en TVA sur marge", accent: "#0F766E", rows: fPageRowsMarge, total: compFilteredMarge.length, page: fPageClampedMarge, setPage: setFournPageMarge },
                            ].map(t => React.createElement("div", { key: t.key, style: { marginBottom: 18 } },
                                React.createElement("div", { style: { fontSize: 12.5, fontWeight: 800, color: t.accent, marginBottom: 8 } },
                                    t.label,
                                    " ",
                                    React.createElement("span", { style: { color: "#999", fontWeight: 700 } },
                                        "(",
                                        t.total,
                                        ")")),
                                React.createElement(Card, { style: { padding: 0, overflow: "hidden" } },
                                    React.createElement("div", { className: "ec-hscroll" },
                                        React.createElement("div", { style: { minWidth: 900, background: "#1A1A1A", padding: "9px 16px", display: "grid", gridTemplateColumns: "80px 1.05fr 55px 108px 1.05fr 75px 1fr 85px", gap: 10 } },
                                            React.createElement(DivSort, { label: "MARQUE", sortKey: "brand", sort: sortFourn, onSort: onSortFourn }),
                                            React.createElement(DivSort, { label: "MOD\u00C8LE", sortKey: "modele", sort: sortFourn, onSort: onSortFourn }),
                                            React.createElement(DivSort, { label: "VENTES", sortKey: "nVentes", sort: sortFourn, onSort: onSortFourn }),
                                            React.createElement(DivSort, { label: "SOURCE", sortKey: "source", sort: sortFourn, onSort: onSortFourn }),
                                            React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase", letterSpacing: "0.4px" } }, "GRADE / TVA"),
                                            React.createElement(DivSort, { label: "PRIX HT", sortKey: "prixHt", sort: sortFourn, onSort: onSortFourn }),
                                            React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase", letterSpacing: "0.4px" } }, "COULEURS / STOCKAGES"),
                                            React.createElement(DivSort, { label: "STOCK DISPO", sortKey: "stockDispo", sort: sortFourn, onSort: onSortFourn })),
                                        t.rows.map((p, i) => React.createElement("div", { key: i, className: "ec-row-hover", style: { minWidth: 900, padding: "8px 16px", display: "grid", gridTemplateColumns: "80px 1.05fr 55px 108px 1.05fr 75px 1fr 85px", gap: 10, alignItems: "center", borderBottom: "1px solid #F5F5F5", borderLeft: `3px solid ${SOURCE_C[p.source] || "#eee"}`, background: i % 2 === 0 ? WHITE : "#FAFAFA" } },
                                            React.createElement(BrandBadge, { brand: p.brand }),
                                            React.createElement("span", { style: { fontWeight: 700, fontSize: 12 } }, p.modele),
                                            React.createElement("span", { style: { fontSize: 11, color: "#888" } }, p.nVentes),
                                            React.createElement(SourceBadge, { source: p.source }),
                                            React.createElement(FournGradeTva, { gradeTva: p.gradeTva }),
                                            React.createElement("span", { style: { fontSize: 12, fontWeight: 800 } },
                                                p.prixHt,
                                                "\u20AC"),
                                            React.createElement("span", { style: { fontSize: 10, color: "#888" } },
                                                p.couleurs,
                                                " \u00B7 ",
                                                p.stockages),
                                            React.createElement("span", { style: { fontSize: 12, color: "#888" } }, p.stockDispo))),
                                        t.total === 0 && React.createElement("div", { style: { padding: "36px", textAlign: "center", color: "#ccc" } },
                                            React.createElement("div", { style: { fontSize: 30, marginBottom: 6 } }, "\uD83D\uDCED"),
                                            "Aucune offre trouv\u00E9e")),
                                    React.createElement(Pagination, { page: t.page, setPage: t.setPage, total: t.total }))))),
                        fournView === "stock" && React.createElement(React.Fragment, null,
                            React.createElement(Card, { style: { marginBottom: 12, borderLeft: `5px solid ${SOURCE_C[fournStockSource]}` } },
                                React.createElement(SectionTitle, { color: SOURCE_C[fournStockSource] },
                                    "\uD83D\uDCE6 Stock cibl\u00E9 \u2014 ",
                                    React.createElement(SourceBadge, { source: fournStockSource, big: true })),
                                React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 12 } }, "Uniquement les mod\u00E8les qu'EasyCash a d\u00E9j\u00E0 vendus au moins une fois (pas tout le catalogue brut du fournisseur, cf. \"d\u00E9tails\" ci-dessus pour la m\u00E9thode), une ligne par combinaison mod\u00E8le \u00D7 grade \u00D7 couleur \u00D7 stockage. Choisissez un fournisseur, filtrez par grade si besoin."),
                                React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 } }, ["DIPLI", "FOXWAY", "RECOMMERCE"].map(s => React.createElement("button", { key: s, onClick: () => { setFournStockSource(s); setFournStockGrade("TOUS"); setFournStockPage(1); }, style: { background: fournStockSource === s ? SOURCE_C[s] : WHITE, color: fournStockSource === s ? WHITE : "#444", border: `1.5px solid ${fournStockSource === s ? SOURCE_C[s] : "#E5E7EB"}`, borderRadius: 20, padding: "7px 16px", fontWeight: 800, fontSize: 12.5, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 } },
                                    React.createElement("span", { style: { width: 7, height: 7, borderRadius: "50%", background: fournStockSource === s ? "rgba(255,255,255,0.85)" : SOURCE_C[s] } }),
                                    SOURCE_LABEL[s]))),
                                React.createElement("div", { style: { fontSize: 10, color: "#aaa", fontWeight: 700, marginBottom: 5 } }, "GRADE :"),
                                React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 } }, ["TOUS", ...stockGrades].map(g => React.createElement("button", { key: g, onClick: () => { setFournStockGrade(g); setFournStockPage(1); }, style: { background: fournStockGrade === g ? "#1A1A1A" : "#F0F0F0", color: fournStockGrade === g ? WHITE : "#666", border: "none", borderRadius: 16, padding: "5px 11px", fontSize: 11, fontWeight: 700, cursor: "pointer" } }, g))),
                                React.createElement("div", { style: { fontSize: 10, color: "#aaa", fontWeight: 700, marginBottom: 5 } }, "R\u00C9GIME TVA :"),
                                React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 } }, ["TOUS", "TVA classique", "TVA marge"].map(t => React.createElement("button", { key: t, onClick: () => { setFournStockTva(t); setFournStockPage(1); }, style: { background: fournStockTva === t ? (t === "TVA marge" ? "#0F766E" : t === "TVA classique" ? "#334155" : "#1A1A1A") : "#F0F0F0", color: fournStockTva === t ? WHITE : "#666", border: "none", borderRadius: 16, padding: "5px 11px", fontSize: 11, fontWeight: 700, cursor: "pointer" } }, t))),
                                React.createElement("input", { value: fournStockSearch, onChange: e => { setFournStockSearch(e.target.value); setFournStockPage(1); }, placeholder: "\uD83D\uDD0D Marque, mod\u00E8le\u2026", style: { border: "1px solid #E5E7EB", borderRadius: 24, padding: "7px 14px", fontSize: 13, outline: "none", width: "100%", maxWidth: 320, display: "block" } })),
                            React.createElement("div", { className: "grid-4", style: { marginBottom: 12 } },
                                React.createElement(KPI, { small: true, icon: "\uD83D\uDCCB", label: "R\u00E9f\u00E9rences", value: stockFilteredPre.length, sub: `Chez ${SOURCE_LABEL[fournStockSource]}, filtres appliqués`, color: SOURCE_C[fournStockSource] }),
                                React.createElement(KPI, { small: true, icon: "\uD83D\uDCE6", label: "Stock total dispo", value: stockTotalDispo, sub: "Somme des quantit\u00E9s des lignes affich\u00E9es", color: SOURCE_C[fournStockSource] }),
                                React.createElement(KPI, { small: true, icon: "\uD83C\uDFF7\uFE0F", label: "Grades distincts", value: stockGrades.length, sub: stockGrades.join(", ") || "—", color: SOURCE_C[fournStockSource] }),
                                React.createElement(KPI, { small: true, icon: "\uD83C\uDF10", label: "Total cibl\u00E9 3 fourn.", value: FOURNISSEURS_STOCK_COMPLET.length, sub: "Nos mod\u00E8les uniquement, toutes sources confondues", color: "#888" })),
                            React.createElement(Card, { style: { padding: 0, overflow: "hidden" } },
                                React.createElement("div", { className: "ec-hscroll" },
                                    React.createElement("div", { style: { minWidth: 900, background: "#1A1A1A", padding: "9px 16px", display: "grid", gridTemplateColumns: "90px 1.3fr 80px 1fr 1.2fr 80px 90px", gap: 10 } },
                                        React.createElement(DivSort, { label: "MARQUE", sortKey: "brand", sort: sortFournStock, onSort: onSortFournStock }),
                                        React.createElement(DivSort, { label: "MOD\u00C8LE", sortKey: "modele", sort: sortFournStock, onSort: onSortFournStock }),
                                        React.createElement(DivSort, { label: "STOCKAGE", sortKey: "stockage", sort: sortFournStock, onSort: onSortFournStock }),
                                        React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase", letterSpacing: "0.4px" } }, "COULEUR"),
                                        React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: WHITE, textTransform: "uppercase", letterSpacing: "0.4px" } }, "GRADE / TVA"),
                                        React.createElement(DivSort, { label: "PRIX HT", sortKey: "prixHt", sort: sortFournStock, onSort: onSortFournStock }),
                                        React.createElement(DivSort, { label: "STOCK", sortKey: "stock", sort: sortFournStock, onSort: onSortFournStock })),
                                    sPageRows.map((r, i) => React.createElement("div", { key: i, className: "ec-row-hover", style: { minWidth: 900, padding: "8px 16px", display: "grid", gridTemplateColumns: "90px 1.3fr 80px 1fr 1.2fr 80px 90px", gap: 10, alignItems: "center", borderBottom: "1px solid #F5F5F5", borderLeft: `3px solid ${SOURCE_C[fournStockSource]}`, background: i % 2 === 0 ? WHITE : "#FAFAFA" } },
                                        React.createElement(BrandBadge, { brand: r.brand }),
                                        React.createElement("span", { style: { fontWeight: 700, fontSize: 12 } }, r.modele),
                                        React.createElement("span", { style: { fontSize: 11, color: "#888" } }, r.stockage ? `${r.stockage} Go` : "—"),
                                        React.createElement("span", { style: { fontSize: 11, color: "#888" } }, r.couleur || "—"),
                                        React.createElement(FournGradeTva, { gradeTva: r.gradeTva }),
                                        React.createElement("span", { style: { fontSize: 12, fontWeight: 800 } }, r.prixHt != null ? `${r.prixHt}€` : "—"),
                                        React.createElement("span", { style: { fontSize: 12, color: "#888" } }, r.stock))),
                                    stockFiltered.length === 0 && React.createElement("div", { style: { padding: "36px", textAlign: "center", color: "#ccc" } },
                                        React.createElement("div", { style: { fontSize: 30, marginBottom: 6 } }, "\uD83D\uDCED"),
                                        "Aucune r\u00E9f\u00E9rence trouv\u00E9e")),
                                React.createElement(Pagination, { page: sPageClamped, setPage: setFournStockPage, total: stockFiltered.length }))));
                })(),
                React.createElement("div", { style: { textAlign: "center", fontSize: 10.5, color: "#bbb", marginTop: 22, paddingTop: 14, borderTop: "1px solid #E5E7EB" } },
                    React.createElement("div", null, tab === "fournisseurs" ? `Dernière mise à jour Fournisseurs : ${DERNIERE_MAJ_FOURNISSEURS}` : tab === "priorites" ? `Dernière mise à jour : ${LBC_DERNIERE_MAJ ? LBC_DERNIERE_MAJ.split(" ")[0] : DERNIERE_MAJ_PRIORITES}` : `Dernière mise à jour : ${DERNIERE_MAJ_APP}`),
                    React.createElement("div", { style: { marginTop: 3 } },
                        "\u00A9 ",
                        new Date().getFullYear(),
                        " Gelbard Jason"))))));
}

async function ecBootstrap() {
  try {
    const res = await fetch("./data.json", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      if (d && d.notifQuotidien) NOTIF_QUOTIDIEN = d.notifQuotidien;
      if (d && d.lbcDerniereMaj !== undefined) LBC_DERNIERE_MAJ = d.lbcDerniereMaj;
      if (d && Array.isArray(d.lbcDeals)) LBC_DEALS = d.lbcDeals;
      if (d && Array.isArray(d.actuTelephonie)) NOTIF_ACTUALITE_TELEPHONIE = d.actuTelephonie;
    }
  } catch (e) {}
  const __root = ReactDOM.createRoot(document.getElementById("root"));
  __root.render(React.createElement(App, null));
}
ecBootstrap();
