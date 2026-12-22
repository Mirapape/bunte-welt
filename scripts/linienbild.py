"""Bereitet eine Strichzeichnung (Ausmalbild) als Linienbild-Motiv vor.

Aufruf: python3 scripts/linienbild.py <id> <eingabe.png> <ausgabe-ordner> [--transparent] [--poster]

--poster: großes Ausmalbild (ganze Seite). Alle Linien sind vorgedruckt, nichts zum Nachzeichnen,
das ganze Blatt ist bemalbar.

Liegt im Ausgabeordner eine gruppen.json, werden die Linien zu Körperteilen zusammengefasst:
[{"name": "haare", "bereiche": [[x0, y0, x1, y1], …]}, …] in Motiv-Einheiten. Jede Linie kommt in die
erste Gruppe, in deren Bereichen der größte Teil der Linie liegt; sonst in die nächstgelegene.

Erzeugt im Ausgabeordner (alles in doppelter Motiv-Auflösung):
  kontur.png  – Linien zum Nachzeichnen (schwarz, Deckkraft = Linie)
  detail.png  – kleine Linien, immer vorgedruckt (Augen, Wimpern, Mund …)
  flaeche.png – Umriss der Figur (weiß, außen durchsichtig)
  vorschau.png – kleines Vorschaubild für die Auswahl
  striche.json – Konturen (je Kontur eine oder mehrere Mittellinien) in Motiv-Einheiten
"""
import json, sys, os
import numpy as np
from PIL import Image
from scipy import ndimage

DETAIL_UNTER = 70     # kürzere Linien (Motiv-Einheiten) werden vorgedruckte Details
RAND = 36             # Rand um den Inhalt (Motiv-Einheiten)


def lade(pfad, transparent):
    im = Image.open(pfad)
    if transparent:
        im = im.convert('RGBA')
        if im.height < 2000:  # kleine Vorlage: auf doppelte Größe wie die übrigen Linienbilder
            im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
        a = np.asarray(im).astype(np.float32) / 255
        lum = a[..., :3].mean(-1)
        alpha = a[..., 3]
        tinte = alpha * (1 - lum)
        # Kanten so knackig wie bei weißem Hintergrund; Rauschen fast weißer Flächen fällt weg
        tinte = np.clip((tinte - 0.5) * 3.6 + 0.5, 0, 1)
        return tinte, None
    # Weißer Hintergrund: auf doppelte Größe, Kanten weich aber knackig
    g = im.convert('L')
    g = g.resize((g.width * 2, g.height * 2), Image.LANCZOS)
    lum = np.asarray(g).astype(np.float32)
    tinte = np.clip((150 - lum) / 70 + 0.5, 0, 1)
    return tinte, None


def zhang_suen(b):
    b = b.copy().astype(np.uint8)
    while True:
        changed = False
        for step in (0, 1):
            p = np.pad(b, 1)
            P2 = p[:-2, 1:-1]; P3 = p[:-2, 2:]; P4 = p[1:-1, 2:]; P5 = p[2:, 2:]
            P6 = p[2:, 1:-1]; P7 = p[2:, :-2]; P8 = p[1:-1, :-2]; P9 = p[:-2, :-2]
            nb = [P2, P3, P4, P5, P6, P7, P8, P9]
            B = sum(n.astype(np.int32) for n in nb)
            A = sum(((nb[i] == 0) & (nb[(i + 1) % 8] == 1)).astype(np.int32) for i in range(8))
            if step == 0:
                c = (P2 * P4 * P6 == 0) & (P4 * P6 * P8 == 0)
            else:
                c = (P2 * P4 * P8 == 0) & (P2 * P6 * P8 == 0)
            weg = (b == 1) & (B >= 2) & (B <= 6) & (A == 1) & c
            if weg.any():
                b[weg] = 0
                changed = True
        if not changed:
            return b.astype(bool)


NB = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def kanten(skel):
    H, W = skel.shape
    deg = ndimage.convolve(skel.astype(np.int32), np.ones((3, 3), np.int32), mode='constant') - 1
    deg[~skel] = 0
    knoten = skel & (deg != 2)
    lab, n = ndimage.label(knoten, structure=np.ones((3, 3)))
    besucht = np.zeros_like(skel)
    edges = []  # (knotenA, knotenB, punkte)

    def nachbarn(y, x):
        for dy, dx in NB:
            yy, xx = y + dy, x + dx
            if 0 <= yy < H and 0 <= xx < W and skel[yy, xx]:
                yield yy, xx

    ys, xs = np.nonzero(knoten)
    for y, x in zip(ys, xs):
        for ny, nx in nachbarn(y, x):
            if knoten[ny, nx] or besucht[ny, nx]:
                continue
            pfad = [(y, x), (ny, nx)]
            besucht[ny, nx] = True
            prev = (y, x)
            cur = (ny, nx)
            ende = None
            while True:
                nxt = None
                for q in nachbarn(*cur):
                    if q == prev:
                        continue
                    if knoten[q] and lab[q] != lab[y, x] or (knoten[q] and len(pfad) > 2):
                        ende = q
                        break
                    if not knoten[q] and not besucht[q]:
                        nxt = q
                if ende is not None:
                    pfad.append(ende)
                    break
                if nxt is None:
                    break
                besucht[nxt] = True
                pfad.append(nxt)
                prev, cur = cur, nxt
            a = lab[y, x]
            b = lab[ende] if ende is not None else -1
            edges.append([a, b, pfad])
    # reine Schleifen ohne Knoten
    rest = skel & ~knoten & ~besucht
    for y, x in zip(*np.nonzero(rest)):
        if besucht[y, x]:
            continue
        pfad = [(y, x)]
        besucht[y, x] = True
        cur = (y, x)
        while True:
            nxt = None
            for q in nachbarn(*cur):
                if not besucht[q] and not knoten[q]:
                    nxt = q
                    break
            if nxt is None:
                break
            besucht[nxt] = True
            pfad.append(nxt)
            cur = nxt
        pfad.append(pfad[0])
        edges.append([-2, -2, pfad])
    return edges, lab, deg


def richtung(pfad, vom_anfang, n=14):
    p = pfad if vom_anfang else pfad[::-1]
    a = np.array(p[0], float)
    b = np.array(p[min(n, len(p) - 1)], float)
    d = b - a
    return d / (np.linalg.norm(d) + 1e-9)


def verketten(edges):
    # Kanten-Enden an jedem Knoten nach guter Fortsetzung paaren
    enden = {}
    for i, (a, b, p) in enumerate(edges):
        if a >= 1:
            enden.setdefault(a, []).append((i, 0))
        if b >= 1:
            enden.setdefault(b, []).append((i, 1))
    paar = {}
    for k, lst in enden.items():
        kand = []
        for x in range(len(lst)):
            for y in range(x + 1, len(lst)):
                (i, si), (j, sj) = lst[x], lst[y]
                if i == j:
                    continue
                d1 = richtung(edges[i][2], si == 0)
                d2 = richtung(edges[j][2], sj == 0)
                kand.append((float(d1 @ d2), lst[x], lst[y]))
        kand.sort()
        frei = set(lst)
        for dot, e1, e2 in kand:
            if dot > -0.5:
                break
            if e1 in frei and e2 in frei:
                paar[e1] = e2
                paar[e2] = e1
                frei -= {e1, e2}
    genutzt = set()
    ketten = []

    def lauf(i, s):
        # Kante i ab Ende s durchlaufen, dann über Paarungen weiter
        pts = []
        while i not in genutzt:
            genutzt.add(i)
            p = edges[i][2] if s == 0 else edges[i][2][::-1]
            pts.extend(p if not pts else p[1:])
            weiter = paar.get((i, 1 - s))
            if weiter is None:
                break
            i, s = weiter
        return pts

    for i in range(len(edges)):
        if i in genutzt:
            continue
        # Anfang suchen: ein Ende ohne Partner
        start = None
        for s in (0, 1):
            if (i, s) not in paar:
                start = (i, s)
        if start is None:
            continue
        # rückwärts bis zum freien Ende gehen
        ketten.append(lauf(*start))
    for i in range(len(edges)):
        if i not in genutzt:
            ketten.append(lauf(i, 0) + [])
    return ketten


def glaetten(pts, w=3):
    a = np.array(pts, float)
    if len(a) < 2 * w + 2:
        return a
    geschlossen = np.allclose(a[0], a[-1])
    k = np.ones(2 * w + 1) / (2 * w + 1)
    if geschlossen:
        b = np.concatenate([a[-w - 1:-1], a, a[1:w + 1]])
        out = np.stack([np.convolve(b[:, i], k, 'valid') for i in range(2)], 1)
        out[-1] = out[0]
        return out
    out = np.stack([np.convolve(np.pad(a[:, i], w, mode='edge'), k, 'valid') for i in range(2)], 1)
    out[0], out[-1] = a[0], a[-1]
    return out


def rdp(a, eps):
    if len(a) < 3:
        return a
    s, e = a[0], a[-1]
    d = e - s
    n = np.hypot(*d)
    if n < 1e-9:
        dist = np.hypot(*(a - s).T)
    else:
        dist = np.abs(d[0] * (a[:, 1] - s[1]) - d[1] * (a[:, 0] - s[0])) / n
    i = int(np.argmax(dist))
    if dist[i] > eps:
        return np.concatenate([rdp(a[:i + 1], eps)[:-1], rdp(a[i:], eps)])
    return np.array([s, e])


def laenge(a):
    return float(np.hypot(*np.diff(a, axis=0).T).sum())


def main():
    mid, src, out = sys.argv[1], sys.argv[2], sys.argv[3]
    transparent = '--transparent' in sys.argv
    os.makedirs(out, exist_ok=True)
    tinte, _ = lade(src, transparent)
    if '--poster' in sys.argv:
        return poster(mid, tinte, out)
    ink = tinte > 0.5
    H, W = ink.shape
    # Außen = vom Rand erreichbar ohne Linie
    lab, n = ndimage.label(~ink)
    rand = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    aussen = np.isin(lab, list(rand))
    innen = ~aussen
    # Zuschnitt
    ys, xs = np.nonzero(innen)
    r = RAND * 2
    y0, y1 = max(0, ys.min() - r), min(H, ys.max() + r + 1)
    x0, x1 = max(0, xs.min() - r), min(W, xs.max() + r + 1)
    # gerade Maße (Motiv-Einheiten = halbe Pixel)
    y1 -= (y1 - y0) % 2
    x1 -= (x1 - x0) % 2
    tinte, ink, innen = tinte[y0:y1, x0:x1], ink[y0:y1, x0:x1], innen[y0:y1, x0:x1]
    H, W = ink.shape

    skel = zhang_suen(ink)
    # Typische halbe Linienstärke dieses Bilds (Pixel): Maßstab für „dick“
    halb = float(np.median(ndimage.distance_transform_edt(ink)[skel]))

    # Dicke schwarze Flächen (Pupillen) sind vorgedruckt – „dick“ heißt deutlich dicker als die Linien des Bilds
    r = max(28, round(2.2 * halb))
    yy, xx = np.mgrid[-r:r + 1, -r:r + 1]
    scheibe = xx * xx + yy * yy <= r * r
    geoeffnet = ndimage.binary_opening(ink, structure=scheibe)
    # nur große Flächen (Pupillen); dicke Knoten und breite Bänder zwischen Linien bleiben Linie
    lab_d, n_d = ndimage.label(geoeffnet)
    if n_d:
        groesse_d = ndimage.sum(geoeffnet, lab_d, range(1, n_d + 1))
        geoeffnet = np.isin(lab_d, 1 + np.nonzero(groesse_d >= np.pi * max(45, 4 * halb) ** 2)[0])
    # Die ganze Pupille zurückholen (auch dünne Stellen am Lichtpunkt): Tinte in Reichweite der gefundenen Fläche
    dick = (ink & ndimage.binary_dilation(geoeffnet, structure=scheibe)) | ndimage.binary_dilation(geoeffnet, iterations=3)

    dick_nah = ndimage.binary_dilation(dick, iterations=10 + (r - 28))
    edges, klab, deg = kanten(skel)
    # Sporne entfernen (kurze Äste mit freiem Ende)
    def ist_ende(k):
        return k >= 1 and np.any((klab == k) & (deg == 1))
    endknoten = {k for k in set(e[0] for e in edges) | set(e[1] for e in edges) if k >= 1 and ist_ende(k)}
    edges = [e for e in edges if not (len(e[2]) < 24 and (e[0] in endknoten or e[1] in endknoten or e[1] == -1) and not (e[0] == -2))]
    ketten = verketten(edges)
    # Kettenenden: frei (Linienende) oder an einer Verzweigung?
    frei = np.zeros_like(skel)
    frei[(deg <= 1) & skel] = True

    striche, details = [], []
    behalten = np.zeros((H, W), np.int32)  # Kettennummer+1 je Skelettpixel
    klasse = {}
    for idx, k in enumerate(ketten):
        if len(k) < 2:
            continue
        a = np.array(k, float)
        lg = laenge(a) / 2
        nr = idx + 1
        for (y, x) in k:
            behalten[y, x] = nr
        im_dicken = np.mean([dick[y, x] for (y, x) in k]) > 0.4
        # frei stehend (beide Enden frei oder geschlossen) oder am Auge (Wimpern)
        allein = (frei[k[0]] and frei[k[-1]]) or np.allclose(a[0], a[-1])
        am_auge = any(dick_nah[q] for q in k)
        if lg < 16 and not im_dicken and not allein:
            klasse[nr] = 'stummel'  # winziger Rest: gehört zur Linie, wird nicht eigens nachgezeichnet
        elif im_dicken or (lg < DETAIL_UNTER and (allein or am_auge)):
            klasse[nr] = 'detail'
        else:
            klasse[nr] = 'kontur'
            striche.append(k)
    # Jeder Linienpixel gehört zur nächsten Kette
    _, (iy, ix) = ndimage.distance_transform_edt(behalten == 0, return_indices=True)
    naechste = behalten[iy, ix]
    ist_detail = np.isin(naechste, [k for k, v in klasse.items() if v == 'detail']) | dick
    # Tintenflecken ohne eigene Kette (Punkte, Nasenlöcher) sind ebenfalls Details
    lab_i, n_i = ndimage.label(ink)
    if n_i:
        mit_kette = np.zeros(n_i + 1, bool)
        mit_kette[np.unique(lab_i[behalten > 0])] = True
        ist_detail |= (lab_i > 0) & ~mit_kette[lab_i]

    def png(alpha, farbe, name):
        a = (np.clip(alpha, 0, 1) * 255).round().astype(np.uint8)
        rgba = np.zeros((H, W, 4), np.uint8)
        rgba[..., :3] = farbe
        rgba[..., 3] = a
        Image.fromarray(rgba).save(os.path.join(out, name), optimize=True)

    kontur_alpha = np.where(ist_detail, 0, tinte)
    detail_alpha = np.where(ist_detail, tinte, 0)
    png(kontur_alpha, (0, 0, 0), 'kontur.png')
    png(detail_alpha, (0, 0, 0), 'detail.png')
    flaeche = np.maximum(innen.astype(np.float32), tinte)
    flaeche = ndimage.binary_fill_holes(flaeche > 0.5).astype(np.float32) * np.maximum(flaeche, 1.0)
    flaeche = np.maximum(flaeche.clip(0, 1) * (innen | (tinte > 0.02)), tinte)
    png(flaeche, (255, 255, 255), 'flaeche.png')
    # Vorschau: weiß gefüllt mit schwarzen Linien
    v = np.zeros((H, W, 4), np.float32)
    v[..., :3] = 255 * (1 - tinte[..., None])
    v[..., 3] = flaeche * 255
    vim = Image.fromarray(v.round().astype(np.uint8))
    vim.thumbnail((520, 520), Image.LANCZOS)
    vim.save(os.path.join(out, 'vorschau.png'), optimize=True)
    def linie(pix):
        g = rdp(glaetten(np.array(pix, float)), 0.7)
        return (g[:, ::-1] / 2).round(1).flatten().tolist()  # x, y in Motiv-Einheiten

    # Zu Konturen zusammenfassen
    gpfad = os.path.join(out, 'gruppen.json')
    if os.path.exists(gpfad):
        gruppen = json.load(open(gpfad))
        teile = {g['name']: [] for g in gruppen}  # gleicher Name mehrfach = eine Gruppe

        def anteil(pts, boxen):
            p = np.array(pts).reshape(-1, 2)
            drin = np.zeros(len(p), bool)
            for x0_, y0_, x1_, y1_ in boxen:
                drin |= (p[:, 0] >= x0_) & (p[:, 0] <= x1_) & (p[:, 1] >= y0_) & (p[:, 1] <= y1_)
            return drin.mean()

        def abstand(pts, boxen):
            p = np.array(pts).reshape(-1, 2).mean(0)
            return min(np.hypot(max(b[0] - p[0], 0, p[0] - b[2]), max(b[1] - p[1], 0, p[1] - b[3])) for b in boxen)

        def gruppe(pix):
            pts = [c for (y, x) in pix for c in (x / 2, y / 2)]
            ziel = next((g['name'] for g in gruppen if anteil(pts, g['bereiche']) >= 0.55), None)
            return ziel or min(gruppen, key=lambda g: abstand(pts, g['bereiche']))['name']

        for k in striche:
            # An Verzweigungen teilen, jedes Stück für sich zuordnen
            stuecke, cur = [], [k[0]]
            for q in k[1:]:
                cur.append(q)
                if klab[q] > 0 and len(cur) > 1:
                    stuecke.append(cur)
                    cur = [q]
            if len(cur) > 1:
                stuecke.append(cur)
            # Winzige Stücke (viele kleine Verzweigungen) erst zu ausreichend langen Stücken zusammenlegen,
            # sonst reicht eine Zuordnung von Winzling zu Winzling weiter
            lang, cur = [], None
            for st in stuecke:
                cur = list(st) if cur is None else cur + st[1:]
                if len(cur) >= 24:
                    lang.append(cur)
                    cur = None
            if cur is not None:
                if lang:
                    lang[-1].extend(cur[1:])
                else:
                    lang.append(cur)
            stuecke = lang
            namen = [gruppe(st) for st in stuecke]
            lauf, name = list(stuecke[0]), namen[0]
            for st, n in zip(stuecke[1:], namen[1:]):
                if n == name:
                    lauf.extend(st[1:])
                else:
                    teile[name].append(linie(lauf))
                    lauf, name = list(st), n
            teile[name].append(linie(lauf))
        konturen = [{'id': n, 'teile': t} for n, t in teile.items() if t]
    else:
        konturen = [{'id': f's{i}', 'teile': [linie(k)]} for i, k in enumerate(striche)]
    for kt in konturen:
        print(' ', kt['id'], len(kt['teile']), 'Linien')
    json.dump({'id': mid, 'w': W // 2, 'h': H // 2, 'konturen': konturen}, open(os.path.join(out, 'striche.json'), 'w'), separators=(',', ':'))
    # Prüfbild
    dbg = np.full((H, W, 3), 255, np.uint8)
    dbg[ink & ~ist_detail] = (205, 205, 215)
    dbg[ink & ist_detail] = (40, 40, 40)
    im = Image.fromarray(dbg)
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    rng = np.random.default_rng(3)
    for kt in konturen:
        col = tuple(int(c) for c in rng.integers(30, 230, 3))
        for s in kt['teile']:
            p = np.array(s).reshape(-1, 2) * 2
            d.line([tuple(q) for q in p], fill=col, width=7)
    for gx in range(0, W, 200):
        d.line([(gx, 0), (gx, H)], fill=(255, 120, 120), width=1)
        d.text((gx + 4, 4), str(gx // 2), fill=(200, 0, 0))
    for gy in range(0, H, 200):
        d.line([(0, gy), (W, gy)], fill=(255, 120, 120), width=1)
        d.text((4, gy + 4), str(gy // 2), fill=(200, 0, 0))
    im.thumbnail((1100, 1100))
    im.save(os.path.join(out, '_pruefung.png'))
    print(mid, 'Motiv', W // 2, 'x', H // 2, 'Konturen', len(striche), 'Details', sum(1 for v in klasse.values() if v == 'detail'),
          'Punkte', sum(len(t) // 2 for kt in konturen for t in kt['teile']))


def poster(mid, tinte, out):
    """Ausmalbild: ganze Seite bemalbar, alle Linien fest vorgedruckt, keine Konturen zum Nachzeichnen."""
    ink = tinte > 0.5
    ys, xs = np.nonzero(ink)
    r = RAND * 2
    H0, W0 = ink.shape
    y0, y1 = max(0, ys.min() - r), min(H0, ys.max() + r + 1)
    x0, x1 = max(0, xs.min() - r), min(W0, xs.max() + r + 1)
    y1 -= (y1 - y0) % 2
    x1 -= (x1 - x0) % 2
    tinte = tinte[y0:y1, x0:x1]
    H, W = tinte.shape

    def png(alpha, farbe, name):
        rgba = np.zeros((H, W, 4), np.uint8)
        rgba[..., :3] = farbe
        rgba[..., 3] = (np.clip(alpha, 0, 1) * 255).round().astype(np.uint8)
        Image.fromarray(rgba).save(os.path.join(out, name), optimize=True)

    png(np.zeros((H, W)), (0, 0, 0), 'kontur.png')
    png(tinte, (0, 0, 0), 'detail.png')
    png(np.ones((H, W)), (255, 255, 255), 'flaeche.png')
    v = np.full((H, W), 255, np.float32) * (1 - tinte)
    vim = Image.fromarray(v.round().astype(np.uint8)).convert('RGB')
    vim.thumbnail((520, 520), Image.LANCZOS)
    vim.save(os.path.join(out, 'vorschau.png'), optimize=True)
    json.dump({'id': mid, 'w': W // 2, 'h': H // 2, 'konturen': []}, open(os.path.join(out, 'striche.json'), 'w'), separators=(',', ':'))
    print(mid, 'Ausmalbild', W // 2, 'x', H // 2)


if __name__ == '__main__':
    main()
