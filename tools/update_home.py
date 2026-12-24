"""Rebuild the topic list used by the search box of the home page (index.html).

Run it from the repository root after adding or renaming a page:
    python tools/update_home.py           # rewrite the list
    python tools/update_home.py --check   # only tell whether it is up to date
"""
import html
import json
import os
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
if os.name == "nt" and not str(ROOT).startswith("\\\\?\\"):
    ROOT = pathlib.Path("\\\\?\\" + str(ROOT))  # Windows: some paths are longer than 260 characters
HOME = ROOT / "index.html"
QM = "Args/Phy/MQ/"
MARK = re.compile(r'(<script id="topics" type="application/json">)(.*?)(</script>)', re.S)

# Physics I and the matter notes are images: their titles are written here.
PHYSICS_1 = [
    (1, "Vectors, kinematics, dynamics", "Vettori, cinematica, dinamica"),
    (39, "Units and dimensions", "Unità di misura e dimensioni"),
    (57, "Work and energy", "Lavoro ed energia"),
    (76, "Momentum, collisions and rotations", "Quantità di moto, urti e rotazioni"),
    (97, "Angular momentum of rigid bodies", "Momento angolare dei corpi rigidi"),
    (117, "Statics", "Statica"),
    (119, "Oscillations and waves", "Oscillazioni e onde"),
    (148, "Thermodynamics", "Termodinamica"),
]
MATTER = [
    (2, "Hydrogen-like atoms: Schrödinger equation, quantum numbers, orbital angular momentum", "Atomi idrogenoidi: equazione di Schrödinger, numeri quantici, momento angolare orbitale"),
    (4, "Hydrogen-like atoms: orbitals, radial distributions, Rydberg spectrum", "Atomi idrogenoidi: orbitali, distribuzioni radiali, spettro di Rydberg"),
    (7, "Spectroscopic notation, reduced mass, orbital magnetic moment", "Notazione spettroscopica, massa ridotta, momento magnetico orbitale"),
    (10, "Zeeman effect, electron spin, spin-orbit interaction", "Effetto Zeeman, spin elettronico, interazione spin-orbita"),
    (13, "Anomalous Zeeman effect, fine and hyperfine structure, Stark effect, Landé factor", "Zeeman anomalo, struttura fine e iperfine, effetto Stark, fattore di Landé"),
    (16, "Radiation and matter: Einstein coefficients, black body, electric dipole", "Radiazione e materia: coefficienti di Einstein, corpo nero, dipolo elettrico"),
    (21, "Microscopic theory of radiation and matter", "Teoria microscopica dell'interazione radiazione-materia"),
    (24, "Selection rules, linewidth and laser", "Regole di selezione, larghezza di riga e laser"),
    (28, "Helium atom: antisymmetry, singlet and triplet", "Atomo di elio: antisimmetria, singoletto e tripletto"),
    (31, "Excited helium, exchange integral, alkali atoms", "Elio eccitato, integrale di scambio, atomi alcalini"),
    (34, "Many-electron atoms: central field and self-consistent method", "Atomi a molti elettroni: campo centrale e metodo autoconsistente"),
    (39, "Slater determinant, Pauli principle, electron configurations", "Determinante di Slater, principio di Pauli, configurazioni elettroniche"),
    (42, "Hartree-Fock, LS and jj coupling, spectroscopic terms", "Hartree-Fock, accoppiamento LS e jj, termini spettroscopici"),
    (45, "Molecules: Born-Oppenheimer approximation, ionic and covalent bonds", "Molecole: approssimazione di Born-Oppenheimer, legame ionico e covalente"),
    (53, "Diatomic molecules: rigid rotor and rotational spectrum", "Molecole biatomiche: rotore rigido e spettro rotazionale"),
    (57, "Molecular vibrations, Rayleigh and Raman scattering", "Vibrazioni molecolari, scattering Rayleigh e Raman"),
    (57, "Electronic structure of molecules: LCAO method for H2+", "Struttura elettronica delle molecole: metodo LCAO per H2+"),
    (62, "Molecular orbitals: symmetries, sigma, pi and delta states", "Orbitali molecolari: simmetrie, stati sigma, pi e delta"),
    (66, "General LCAO method: secular equations", "Metodo LCAO generale: equazioni secolari"),
    (71, "Hybrid orbitals, hydrocarbons, benzene", "Ibridazione degli orbitali, idrocarburi, benzene"),
    (75, "Introduction to solids: order and periodic conditions", "Introduzione ai solidi: ordine e condizioni periodiche"),
    (78, "Crystallography: lattice, basis, unit cell, Bravais lattices", "Cristallografia: reticolo, base, cella unitaria, reticoli di Bravais"),
    (83, "Real crystal structures, start of lattice dynamics", "Strutture cristalline reali, inizio della dinamica reticolare"),
    (87, "Lattice vibrations: monatomic and diatomic chain", "Vibrazioni del reticolo: catena monoatomica e biatomica"),
    (91, "Lattice vibrations in 3D: acoustic and optical branches, reciprocal lattice", "Vibrazioni del reticolo in 3D: rami acustici e ottici, reticolo reciproco"),
    (93, "Crystalline solids in the harmonic approximation", "Solidi cristallini in approssimazione armonica"),
    (96, "Phonons and lattice specific heat", "Fononi e calore specifico del reticolo"),
    (99, "Einstein and Debye models, heat transport in crystals", "Modelli di Einstein e Debye, trasporto termico nei cristalli"),
    (101, "Electrons in solids: Bloch theorem, Kronig-Penney, bands", "Elettroni nei solidi: teorema di Bloch, Kronig-Penney, bande"),
    (104, "Metals: Drude model, conductivity, free electrons", "Metalli: modello di Drude, conducibilità, elettroni liberi"),
    (106, "Electrons in metals: Fermi-Dirac statistics, Fermi energy", "Elettroni nei metalli: statistica di Fermi-Dirac, energia di Fermi"),
    (108, "Electron motion in bands, effective mass, optical response of metals", "Moto degli elettroni nelle bande, massa efficace, risposta ottica dei metalli"),
    (111, "Sommerfeld model: density of states, electronic specific heat, Wiedemann-Franz", "Modello di Sommerfeld: densità degli stati, calore specifico elettronico, Wiedemann-Franz"),
    (113, "Tight-binding model, valence and conduction bands, gap", "Modello tight-binding, bande di valenza e conduzione, gap"),
    (115, "Semiconductors: electrons, holes, direct and indirect gap", "Semiconduttori: elettroni, buche, gap diretto e indiretto"),
    (117, "Doped semiconductors: donors, acceptors, optical absorption", "Semiconduttori drogati: donatori, accettori, assorbimento ottico"),
]
OTHER = [
    ("fc", "Two bodies: orbits, Euler, Euler-Cromer and Verlet methods", "Due corpi: orbite, metodi di Eulero, Eulero-Cromer e Verlet", "Args/Phy/FC/index.html"),
    ("fc", "Three bodies: an animated gravitational system", "Tre corpi: un sistema gravitazionale animato", "Args/Phy/FC/index.html"),
    ("fc", "Heat equation with finite differences", "Equazione del calore con differenze finite", "Args/Phy/FC/index.html"),
    ("l96", "Lorenz-96 and neural networks: chaos and machine learning", "Lorenz-96 e reti neurali: caos e apprendimento automatico", "Args/Phy/Lorenz96/index.html"),
    ("l96", "Lorenz-96 room in 3D", "La sala 3D di Lorenz-96", "Args/Phy/Lorenz96/showroom/index.html"),
    ("rel", "Lorentz transformations, Michelson-Morley, relativistic dynamics", "Trasformazioni di Lorentz, Michelson-Morley, dinamica relativistica", "Args/Phy/Relativity/index.html"),
    ("sm", "Formula sheet: theory", "Formulario: la teoria", "Args/Phy/Struttura/formulary/Formulario1_V7.1.html"),
    ("sm", "Formula sheet: exercises, constants and units", "Formulario: esercizi, costanti e unità", "Args/Phy/Struttura/formulary/Formulario2_V7.1.html"),
    ("sm", "Syllabus, with Wikipedia articles", "Programma, con le voci di Wikipedia", "Args/Phy/Struttura/formulary/Struttura_WikiMap.html"),
    ("math", "Mandelbrot set", "Insieme di Mandelbrot", "Args/Math/Fractals/mandelbrot.html"),
    ("math", "Sphere divided into cells", "Sfera divisa in celle", "Args/Math/Fractals/S2cells/globe_levels.html"),
    ("math", "S2 cells on the map", "Celle S2 sulla mappa", "Args/Math/Fractals/S2cells/map.html"),
    ("math", "Square roots of prime numbers", "Radici quadrate dei numeri primi", "Args/Math/Prime-Root-Lab/index.html"),
    ("math", "The last digit of prime numbers", "L'ultima cifra dei numeri primi", "Args/Math/Prime-Root-Lab/geometry.html"),
    ("math", "A wave drawn with prime numbers", "Un'onda disegnata con i numeri primi", "Args/Math/Prime-Root-Lab/gw.html"),
    ("math", "Finding a gravitational wave in the noise", "Cercare un'onda gravitazionale nel rumore", "Args/Math/Prime-Root-Lab/search.html"),
]
SPECIAL = {  # titles that need plainer words
    "set-7-new-multivista": ("Set 7, new version - Infinite well: probability in an interval, superposition of three states", "Set 7, versione nuova - Buca infinita: probabilità in un intervallo, sovrapposizione di tre stati"),
    "set-12-probabilita-transizione": ("Set 12 - Transition probability, time-dependent perturbations", "Set 12 - Probabilità di transizione, perturbazioni dipendenti dal tempo"),
    "p171": ("Geometric series and its form with sines", "Serie geometrica e forma in seni"),
    "p172": ("Observed field and resultant amplitude of many slits", "Campo osservato e ampiezza risultante di molte fenditure"),
}
SIGNS = [(r"\tfrac12", "1/2"), (r"\mathbf{E}\perp\mathbf{B}\perp\mathbf{k}", "E ⊥ B ⊥ k"), (r"\nabla\cdot\mathbf{B}", "∇·B"), (r"\mathbf{E}", "E"), (r"\mathbf{B}", "B"), (r"\theta", "θ"), (r"\alpha", "α"),
         (r"\langle", "⟨"), (r"\rangle", "⟩"), ("^2", "²"), ("^3", "³"), ("L_+", "L₊"), ("L_-", "L₋"), ("L_x", "Lx"),
         ("L_y", "Ly"), ("L_z", "Lz"), ("S_x", "Sx"), ("S_y", "Sy"), (r"\(", ""), (r"\)", "")]


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


def clean(text):
    text = html.unescape(re.sub(r"<[^>]+>", " ", text))
    return re.sub(r"\s+", " ", text).strip()


def plain(text):
    for old, new in SIGNS:
        text = text.replace(old, new)
    if "\\" in text or "_{" in text:
        raise SystemExit(f"Formula to be written by hand: {text}")
    return re.sub(r"\s+", " ", text).replace(" ,", ",").strip()


def dictionary(page):
    start = page.index("{", page.index('id="cp-i18n-data"'))
    return json.loads(page[start:page.index("</script>", start)])


def quantum(folder, kind):
    number = lambda path: [int(x) if x.isdigit() else x for x in re.split(r"(\d+)", path.stem)]
    for path in sorted((ROOT / QM / folder).glob("*.html"), key=lambda path: (not path.stem[0].isdigit(), number(path) if path.stem[0].isalpha() else [])):
        page = path.read_text(encoding="utf-8")
        words = dictionary(page)
        it = clean(re.search(r"<h1[^>]*>(.*?)</h1>", page, re.S)[1])
        if re.fullmatch(r"Esame \d+ - Soluzioni", it):
            it = clean(re.search(r"<h2[^>]*>(.*?)</h2>", page, re.S)[1])
        short = re.fullmatch(r"Esame \d+ \([\d-]+\)", it)  # exams 13 and later: only the title of the page lists the topics
        en, it = SPECIAL.get(path.stem) or ([words["title"][x].split(" | ")[0] for x in ("en", "it")] if short else (words["texts"].get(it) or words["title"]["en"], it))
        yield [kind, plain(en), plain(it), f"{QM}{folder}/{path.name}"]


def physics_2():
    page = read("Args/Phy/PhII/index.html")
    words = dictionary(page)["texts"]
    for name, title in re.findall(r'<section id="(p\d+)">\s*<h2><span class="no">\d+</span> (.*?)</h2>', page):
        it = clean(title)
        if name == "p001":
            continue
        en, it = SPECIAL.get(name) or (words.get(it, it), it)
        yield ["ph2", plain(en), plain(it), f"Args/Phy/PhII/index.html#{name}"]


def topics():
    out = list(quantum("lessons", "qm")) + list(quantum("exercises", "qx")) + list(quantum("exams", "qe"))
    out += list(physics_2())
    out += [["ph1", en, it, f"Args/Phy/PhI/index.html#p{page:03}"] for page, en, it in PHYSICS_1]
    out += [["sm", en, it, f"Args/Phy/Struttura/index.html#page-{page}"] for page, en, it in MATTER]
    out += [list(row) for row in OTHER]
    for row in out:
        if not (ROOT / row[3].split("#")[0]).is_file():
            raise SystemExit(f"Missing page: {row[3]}")
    return out


def main():
    rows = topics()
    text = "[\n" + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") for r in rows) + "\n]"
    raw = HOME.read_bytes().decode("utf-8")
    end = "\r\n" if "\r\n" in raw else "\n"
    page = raw.replace("\r\n", "\n")
    if not MARK.search(page):
        raise SystemExit("The topic list is missing from index.html")
    new = MARK.sub(lambda m: m[1] + text + m[3], page)
    if "--check" in sys.argv[1:]:
        print(f"{len(rows)} topics:", "up to date" if new == page else "OUT OF DATE, run tools/update_home.py")
        sys.exit(new != page)
    HOME.write_bytes(new.replace("\n", end).encode("utf-8"))
    print(f"{len(rows)} topics written")


if __name__ == "__main__":
    main()
