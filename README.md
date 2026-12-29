# Computational Physics

Physics notes to walk through: lessons, exercises and exams, with figures computed while you look.

**Website: https://amrierscuo.github.io/Computational-Physics/** (English and Italian)

| Subject | What is inside |
|---|---|
| [Physics I](https://amrierscuo.github.io/Computational-Physics/Args/Phy/PhI/index.html) | 163 solved exercises on mechanics, waves and thermodynamics |
| [Physics II](https://amrierscuo.github.io/Computational-Physics/Args/Phy/PhII/index.html) | 176 pages of notes on electromagnetism and optics, each with a summary |
| [Special relativity](https://amrierscuo.github.io/Computational-Physics/Args/Phy/Relativity/index.html) | 3 exercise sheets with full solutions |
| [Quantum mechanics](https://amrierscuo.github.io/Computational-Physics/Args/Phy/MQ/index.html) | 90 lessons, exercise sets, 25 solved exams, questions for the oral exam |
| [Structure of matter](https://amrierscuo.github.io/Computational-Physics/Args/Phy/Struttura/index.html) | Notes from 36 lessons and two formula sheets, in Italian |
| [Computational physics](https://amrierscuo.github.io/Computational-Physics/Args/Phy/FC/index.html) | Two bodies and three bodies in Python, with films |
| [Lorenz-96](https://amrierscuo.github.io/Computational-Physics/Args/Phy/Lorenz96/index.html) | Neural networks that imitate a chaotic system |
| [Fractal Atlas](https://amrierscuo.github.io/Computational-Physics/Args/Math/Fractals/index.html) | Mandelbrot set, sphere cells and the S2 map |
| [Prime Root Lab](https://amrierscuo.github.io/Computational-Physics/Args/Math/Prime-Root-Lab/index.html) | Square roots of prime numbers, one digit at a time |

## Working on it

```
git clone https://github.com/amrierscuo/Computational-Physics.git
```

The pages are plain HTML: open `index.html` in a browser. Some of them load their code or data from other files, which a browser does not allow from disk: for those, run `python -m http.server` in this folder and open http://localhost:8000. After adding or renaming a page, run `python tools/update_home.py` to refresh the search on the home page. To publish Math and Physics separately, see [tools/SCOPED_PUBLISHING.md](tools/SCOPED_PUBLISHING.md).
