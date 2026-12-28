
  (function(){
    "use strict";

    const MQ_LANG = window.CP_LANGUAGE === 'en' ? 'en' : 'it';
    const IS_EN = MQ_LANG === 'en';
    const L = (italian, english) => IS_EN ? english : italian;

    // =========================
    // Data (TIMELINE from tree)
    // =========================

    function r(a,b){
      const out=[];
      for(let i=a;i<=b;i++) out.push(`${i}.webp`);
      return out;
    }

    const TIMELINE = [
      // --- P1 ---
      { id:'p1-01', part:'P1', key:'P1·1', title:'1) Esperimenti e intro', subtitle:'Full Exp e intro', path:'P1 › 1) Esperimenti e intro › Full Exp e intro', pages:'1-18', files:[...r(1,17),'18_p1t01.webp'] },
      { id:'p1-02', part:'P1', key:'P1·2', title:'2) Analogie Ottica-Meccanica', subtitle:'Exp doppia fenditura', path:'P1 › 2) Analogie Ottica-Meccanica + Exp doppia fenditura', pages:'18-26', files:['18_p1t02.webp',...r(19,26)] },
      { id:'p1-03', part:'P1', key:'P1·3', title:'3) Pacchetti d’onda gaussiani', subtitle:'TISE/TDSE + intro', path:'P1 › 3) Pac. onde gaussiane + tise_tdse + intro2', pages:'27-43', files:r(27,43) },
      { id:'p1-04', part:'P1', key:'P1·4', title:'4) Continuità + conservazione prob.', subtitle:'', path:'P1 › 4) Continuita_corrente e cons prob tot', pages:'44-46', files:[...r(44,45),'46_p1t01.webp'] },
      { id:'p1-05', part:'P1', key:'P1·5', title:'5) Proprietà e valori medi', subtitle:'', path:'P1 › 5) Proprietà e val medi', pages:'46-53', files:['46_p1t02.webp',...r(47,52),'53_p1t01.webp'] },
      { id:'p1-06', part:'P1', key:'P1·6', title:'6) Teorema di Ehrenfest', subtitle:'', path:'P1 › 6) Th. Ehrenfest', pages:'53-56', files:['53_p1t02.webp',...r(54,56)] },
      { id:'p1-07', part:'P1', key:'P1·7', title:'7) Intro (conti + valori medi)', subtitle:'', path:'P1 › 7) Intro3_conti_val medi_ris eq S', pages:'57-66', files:r(57,66) },
      { id:'p1-08', part:'P1', key:'P1·8', title:'8) Prob. 1D - buca', subtitle:'potenziale generico + part. libera', path:'P1 › 8) Prob1D-Buca-profgenericopotenziale-part_libera', pages:'67-83', files:[...r(67,82),'83_p1t01.webp'] },
      { id:'p1-09', part:'P1', key:'P1·9', title:'9) Step/Barriera', subtitle:'analogia ottica', path:'P1 › 9) Prob1D-Step_Barriera+an_ottica', pages:'83-93', files:['83_p1t02.webp',...r(84,93)] },
      { id:'p1-10', part:'P1', key:'P1·10', title:'10) Buca 2++', subtitle:'', path:'P1 › 10)Buca2++', pages:'94-100', files:[...r(94,99),'100_p1t01.webp'] },

      { id:'p1-11a', part:'P1', key:'P1·11A', title:'11) OA QM vs CL', subtitle:'qm vs cl', path:'P1 › 11) OA qm vs cl + regressioni matematiche › qm vs cl', pages:'100-108', files:['100_p1t02.webp',...r(101,107),'108_p1t01.webp'] },
      { id:'p1-11b', part:'P1', key:'P1·11B', title:'11) OA QM vs CL', subtitle:'regressioni matematiche', path:'P1 › 11) OA qm vs cl + regressioni matematiche › Regressioni matematiche', pages:'108-125', files:['108_p1t02.webp',...r(109,125)] },

      { id:'p1-12', part:'P1', key:'P1·12', title:'12) OA operatoriale', subtitle:'notazione matriciale', path:'P1 › 12) OA operatoriale + not matriciale', pages:'126-132', files:[...r(126,131),'132_p1t01.webp'] },
      { id:'p1-13', part:'P1', key:'P1·13', title:'13) Postulati', subtitle:'', path:'P1 › 13) Postulati', pages:'132-137', files:['132_p1t02.webp',...r(133,136),'137_p1t01.webp'] },

      { id:'p1-14a', part:'P1', key:'P1·14A', title:'14) Osservabili compatibili', subtitle:'', path:'P1 › 14) Oss compatibili + an Ottica › oss compatibili', pages:'137-141', files:['137_p1t02.webp',...r(138,140),'141_p1t02.webp'] },
      { id:'p1-14b', part:'P1', key:'P1·14B', title:'14) Analogia ottica', subtitle:'', path:'P1 › 14) Oss compatibili + an Ottica › an ottica', pages:'141-142', files:['141_p1t01.webp','142_p1t01.webp'] },

      { id:'p1-15', part:'P1', key:'P1·15', title:'15) Indeterminazione', subtitle:'', path:'P1 › 15) Principio di Indeterminazione', pages:'142-145', files:['142_p1t02.webp',...r(143,145)] },
      { id:'p1-16', part:'P1', key:'P1·16', title:'16) Conticini / commutatori', subtitle:'', path:'P1 › 16) conticini commutatori', pages:'146-147', files:['146.webp','147_p1t01.webp'] },

      { id:'p1-17a', part:'P1', key:'P1·17A', title:'17) Momento angolare', subtitle:'intro', path:'P1 › 17) Mom Ang + Sferiche › mom ang › intro mom ang', pages:'147-152', files:['147_p1t02.webp',...r(148,151),'152_p1t01.webp'] },
      { id:'p1-17b', part:'P1', key:'P1·17B', title:'17) Armoniche sferiche', subtitle:'spazio coordinate + extra', path:'P1 › 17) Mom Ang + Sferiche › spazio coordinate e armoniche sferiche', pages:'152-165', files:['152_p1t02.webp',...r(153,156),...r(157,164),'165_p1t01.webp'] },

      { id:'p1-18', part:'P1', key:'P1·18', title:'18) Evoluzione temporale', subtitle:'', path:'P1 › 18)Evoluzione Temporale', pages:'165-169', files:['165_p1t02.webp',...r(166,168),'169_p1t01.webp'] },
      { id:'p1-19', part:'P1', key:'P1·19', title:'19) Conservazione + simm. continue', subtitle:'prodotto diretto', path:'P1 › 19)Leggi conservazione-simm continue e prodotto diretto', pages:'169-175', files:['169_p1t02.webp',...r(170,174),'175_p1t01.webp'] },

      { id:'p1-20a', part:'P1', key:'P1·20A', title:'20) Potenziale centrale', subtitle:'', path:'P1 › 20) Pot Centrale e Coulombiano -Exp SG e Spin › centrale', pages:'175-178', files:['175_p1t02.webp',...r(176,177),'178_p1t01.webp'] },
      { id:'p1-20b', part:'P1', key:'P1·20B', title:'20) Coulombiano + Kummer', subtitle:'', path:'P1 › 20) Pot Centrale e Coulombiano -Exp SG e Spin › coulombiano + kummer', pages:'178-185', files:['178_p1t02.webp',...r(179,185)] },

      { id:'p1-21a', part:'P1', key:'P1·21A', title:'21) Zeeman', subtitle:'', path:'P1 › 21)Zeeman +expSG+ Spin e part interagenti › Zeeman', pages:'186-188', files:['186.webp','187.webp','188_p1t02.webp'] },
      { id:'p1-21b', part:'P1', key:'P1·21B', title:'21) Exp Stern-Gerlach + Spin', subtitle:'', path:'P1 › 21)Zeeman +expSG+ Spin e part interagenti › Exp SG e Spin', pages:'188-199', files:['188_p1t01.webp',...r(189,199)] },
      { id:'p1-21c', part:'P1', key:'P1·21C', title:'21) Particelle non interagenti', subtitle:'intro', path:'P1 › 21)Zeeman +expSG+ Spin e part interagenti › Particelle non interagenti intro', pages:'200-202', files:r(200,202) },

      { id:'p1-22', part:'P1', key:'P1·22', title:'22) 3D EqS', subtitle:'particella libera + OA', path:'P1 › 22)3D eqS-partLibera-OA', pages:'203-207', files:r(203,207) },

      // --- P2 ---
      { id:'p2-23a', part:'P2', key:'P2·23A', title:'23) Composizione J', subtitle:'composizione', path:'P2 › 23)Composizione_J › Composizione', pages:'208-214', files:[...r(208,213),'214_p2t02.webp'] },
      { id:'p2-23b', part:'P2', key:'P2·23B', title:'23) Composizione J', subtitle:'2 fermioni', path:'P2 › 23)Composizione_J › 2 fermioni', pages:'214-215', files:['214_p2t01.webp','215_p2t01.webp'] },

      { id:'p2-24', part:'P2', key:'P2·24', title:'24) Particelle identiche', subtitle:'', path:'P2 › 24) Particelle identiche', pages:'215-220', files:['215_p2t02.webp',...r(216,219),'220_p2t01.webp'] },

      { id:'p2-25a', part:'P2', key:'P2·25A', title:'25) Perturbazioni stazionarie', subtitle:'non degeneri', path:'P2 › 25) Pert staz › non-deg', pages:'220-223', files:['220_p2t02.webp',...r(221,223)] },
      { id:'p2-25b', part:'P2', key:'P2·25B', title:'25) Perturbazioni stazionarie', subtitle:'degeneri', path:'P2 › 25) Pert staz › deg', pages:'224-227', files:[...r(224,226),'227_p2t01.webp'] },

      { id:'p2-26', part:'P2', key:'P2·26', title:'26) Struttura fine', subtitle:'correzioni relativistiche', path:'P2 › 26)Struttura Affine e correzioni relativistiche', pages:'227-236', files:['227_p2t02.webp',...r(228,235),'236_p2t01.webp'] },

      { id:'p2-27', part:'P2', key:'P2·27', title:'27) Hellmann-Feynman', subtitle:'', path:'P2 › 27)Th. Hellman-Feynman', pages:'236-237', files:['236_p2t02.webp','237_p2t01.webp'] },

      { id:'p2-28a', part:'P2', key:'P2·28A', title:'28) Pert. dip. dal tempo', subtitle:'TPDT', path:'P2 › 28)pert dip da t - puls bohr - caso continuo e fine › tpdt', pages:'237-240', files:['237_p2t02.webp','238.webp','239.webp','240_p2t02.webp'] },
      { id:'p2-28b', part:'P2', key:'P2·28B', title:'28) Pert. dip. dal tempo', subtitle:'costante/periodico/risonanza', path:'P2 › 28)pert dip da t - puls bohr - caso continuo e fine › costante-periodico-risonanza e puls bohr', pages:'240-243', files:['240_p2t01.webp',...r(241,243)] },
      { id:'p2-28c', part:'P2', key:'P2·28C', title:'28) Caso continuo', subtitle:'conclusione', path:'P2 › 28)pert dip da t - puls bohr - caso continuo e fine › Caso al continuo e conclusione', pages:'244-249', files:r(244,249) },
    ];

    const TOTAL_BLOCKS = TIMELINE.length;

    // =========================
    // Glossary (minimal but useful)
    // =========================

    const GLOSSARY = [
      { term:'Ehrenfest', desc:'Relazione tra evoluzione quantistica e valori medi (ponte con la classica).', see:['p1-06'] },
      { term:'Continuità', desc:'Equazione di continuità e densità/corrente di probabilità.', see:['p1-04'] },
      { term:'Indeterminazione', desc:'ΔxΔp e limiti di misura. Collegato a commutatori.', see:['p1-15','p1-16'] },
      { term:'Barriera/Step', desc:'Riflessione/trasmissione in 1D e analogie ottiche.', see:['p1-09'] },
      { term:'Operatori', desc:'Notazione operatoriale, matrici e postulati.', see:['p1-12','p1-13'] },
      { term:'Osservabili compatibili', desc:'Commutazione, misure simultanee e base comune.', see:['p1-14a'] },
      { term:'Momento angolare', desc:'Operatori L, armoniche sferiche, base |l,m⟩.', see:['p1-17a','p1-17b'] },
      { term:'Coulomb / Kummer', desc:'Soluzione del problema idrogenoide e funzioni speciali.', see:['p1-20b'] },
      { term:'Stern-Gerlach', desc:'Quantizzazione dello spin e misura discreta.', see:['p1-21b'] },
      { term:'Particelle identiche', desc:'Simmetrizzazione (bosoni/fermioni), stati multipli.', see:['p2-24'] },
      { term:'Perturbazioni staz.', desc:'Degeneri e non degeneri.', see:['p2-25a','p2-25b'] },
      { term:'TPDT', desc:'Perturbazioni dipendenti dal tempo, transizioni e casi limite.', see:['p2-28a','p2-28b','p2-28c'] },
    ];

    // =========================
    // Tracks / Jukebox
    // =========================

    const TRACKS = [
      { id:'t1', label:'I) Quantum Warmup',    file:'../../audio/music-201745.mp3', unlockBlocks: 2,  requiresEgg:false },
      { id:'t2', label:'II) Symmetry Engine',  file:'../../audio/music-423648.mp3', unlockBlocks: 8,  requiresEgg:false },
      { id:'t3', label:'III) Operator Groove', file:'../../audio/music-417477.mp3', unlockBlocks: 16, requiresEgg:false },
      { id:'t4', label:'IV) The Hidden Eigenbeat', file:'../../audio/music-467173.mp3', unlockBlocks: 28, requiresEgg:false },
      // Easter egg: sbloccabile solo dopo le prime 4 + egg
      { id:'t5', label:'V) Wavepacket Ride (Easter Egg)', file:'../../audio/music-bounce-on-it-184234.mp3', unlockBlocks: 999, requiresEgg:true },
      // Boss reward (si sblocca dopo aver completato TUTTE le DIM della bossfight)
      // Nota: nel pacchetto zip includiamo un placeholder; puoi sostituirlo con il tuo file reale.
      { id:'t6', label:'VI) Classical Pack (Endgame)', file:'../../audio/classical-pack-v1.mp3', unlockBlocks: 999, requiresEgg:false, requiresBoss:true },
      { id:'tb', label:'Bossfight Theme', file:'../../audio/1BF-haween-bgmeinherjar-421376_NJNZJFZh.mp3', unlockBlocks: 999, requiresEgg:false, requiresBossAccess:true, hidden:true }
    ];


    // =========================
    // Bossfight DIM list (solo testo; soluzioni opzionali come IMMAGINI, non incluse)
    // =========================
    const BOSS_DIMS = [
      {
        id: 0,
        part: 1,
        title: 'DIM 0 (Base)',
        plain: 'DIM 0 (Base): Postulati + Risoluzione TDSE/TISE: 1. Equazione di Schrödinger e Principio di Sovrapposizione, 2. Misura e Collasso della Funzione d\'Onda (In realtà: "possibili risultati di una misura" quindi Le Osservabili), 3. Probabilità del risultato di una misura (Regola di Born), 4. Valor Medio di un\'Osservabile, 5. Simmetrizzazione dei Prodotti, 6. Riduzione del Pacchetto d\'Onda (Collasso della Funzione d\'Onda)',
        html: String.raw`<b>DIM 0 (Base):</b> Postulati + Risoluzione TDSE/TISE: 1. Equazione di Schrödinger e Principio di Sovrapposizione, 2. Misura e Collasso della Funzione d&rsquo;Onda (In realtà: "possibili risultati di una misura" quindi Le Osservabili), 3. Probabilità del risultato di una misura (Regola di Born), 4. Valor Medio di un&rsquo;Osservabile, 5. Simmetrizzazione dei Prodotti, 6. Riduzione del Pacchetto d&rsquo;Onda (Collasso della Funzione d&rsquo;Onda)`,
      },
      {
        id: 1,
        part: 1,
        title: 'DIM 1',
        plain: 'DIM 1: [Conservazione Globale e "Locale" della Probabilità] (Hermiticità di H + [Equazione di Continuità]) (fino a j⃗ e Gauss-Green)',
        html: String.raw`<b>DIM 1:</b> <span class="br">[Conservazione Globale e &quot;Locale&quot; della Probabilità]</span> <em>(Hermiticità di \(H\) + <span class="br">[Equazione di Continuità]</span>) (fino a \(\vec{j}\) e Gauss-Green)</em>`,
      },
      {
        id: 2,
        part: 1,
        title: 'DIM 2',
        plain: 'DIM 2: [Indeterminazione di Heisenberg] (da commutatori): (ΔA)^2(ΔB)^2 >= 1/4 |<[A,B]>|^2, con A=x, B=p. Identificazione dell\'indeterminazione minima (uguaglianza) e commento sul pacchetto d\'onda gaussiano (stato a minima indeterminazione).',
        html: String.raw`<b>DIM 2:</b> <span class="br">[Indeterminazione di Heisenberg]</span> <em>(da commutatori)</em>: \((\Delta A)^2(\Delta B)^2 \ge \frac{1}{4}\,|\langle [A,B]\rangle|^2\), con \(A=x\), \(B=p\). Identificazione dell&rsquo;indeterminazione minima <em>(uguaglianza)</em> e commento sul pacchetto d&rsquo;onda gaussiano (stato a minima indeterminazione).`,
      },
      {
        id: 3,
        part: 1,
        title: 'DIM 3',
        plain: 'DIM 3: [Compatibili] <=> [A,B] = 0 ([Commutano]) (Non-deg + Deg)',
        html: String.raw`<b>DIM 3:</b> <span class="br">[Compatibili]</span> &lt;=&gt; \([A,B]=0\) (<span class="br">[Commutano]</span>) (Non-deg + Deg)`,
      },
      {
        id: 4,
        part: 1,
        title: 'DIM 4',
        plain: 'DIM 4: Valori di Aspettazione e [Th. di Ehrenfest] + d<x>/dt, d<p>/dt + Evoluzione temporale degli operatori (Schrödinger/Heisenberg/Interaction) + Simmetrie e conservazione (generatori di traslazioni/rotazioni)',
        html: String.raw`<b>DIM 4:</b> Valori di Aspettazione e <span class="br">[Th. di Ehrenfest]</span> + \(\frac{d\langle x\rangle}{dt}\), \(\frac{d\langle p\rangle}{dt}\) + Evoluzione temporale degli operatori (Schrödinger/Heisenberg/Interaction) + Simmetrie e conservazione (generatori di traslazioni/rotazioni)`,
      },
      {
        id: 5,
        part: 1,
        title: 'DIM 5',
        plain: 'DIM 5: Considerazioni Fisiche (Energetiche e Potenziale) + Profilo Generico del Potenziale / [Particella Libera] (autofunzioni di p-hat) + Confronto QM/CL + Step/[Gradino] + [Barriera] + [Buca (finite/infinite)]: Forme ψ, Bordi, R, T via Corrente + Analogia Ottica + [Parita] + Stati legati vs diffusione',
        html: String.raw`<b>DIM 5:</b> Considerazioni Fisiche <em>(Energetiche e Potenziale)</em> + Profilo Generico del Potenziale / <span class="br">[Particella Libera]</span> (autofunzioni di \(\hat p\)) + Confronto QM/CL + Step/<span class="br">[Gradino]</span> + <span class="br">[Barriera]</span> + <span class="br">[Buca (finite/infinite)]</span>: Forme \(\psi\), Bordi, \(R\), \(T\) via Corrente + Analogia Ottica + <span class="br">[Parita]</span> + Stati legati vs diffusione`,
      },
      {
        id: 6,
        part: 1,
        title: 'DIM 6',
        plain: 'DIM 6: Considerazioni Fisiche (Energetiche e Potenziale) + Confronto QM/CL + [OA Operationale]: a, a†, N, Spettro, Ladder',
        html: String.raw`<b>DIM 6:</b> Considerazioni Fisiche <em>(Energetiche e Potenziale)</em> + Confronto QM/CL + <span class="br">[OA Operationale]</span>: \(a, a^\dagger, N\), Spettro, Ladder`,
      },

      {
        id: 7,
        part: 2,
        title: 'DIM 7',
        plain: 'DIM 7: Perturbazioni [Stazionarie] - [Non-deg] E^(1), |ψ^(1)>, E^(2) + [Deg] (Secolare + Diagonalizzazione in S_n)',
        html: String.raw`<b>DIM 7:</b> Perturbazioni <span class="br">[Stazionarie]</span> - <span class="br">[Non-deg]</span> \(E^{(1)},\ |\psi^{(1)}\rangle,\ E^{(2)}\) + <span class="br">[Deg]</span> (Secolare + Diagonalizzazione in \(S_n\))`,
      },
      {
        id: 8,
        part: 2,
        title: 'DIM 8',
        plain: 'DIM 8: [Composizione Momenti Angolari (generici)] J = J1 + J2: ICOC, CG, Ladder + Esempio Fermioni 1/2 + 1/2: Tripletto/Singoloetto (costruzione con J_-)',
        html: String.raw`<b>DIM 8:</b> <span class="br">[Composizione Momenti Angolari (generici)]</span> \(J = J_1 + J_2\): ICOC, CG, Ladder + Esempio Fermioni \(\tfrac12 + \tfrac12\): Tripletto/Singoloetto (costruzione con \(J_-\))`,
      },
      {
        id: 9,
        part: 2,
        title: 'DIM 9',
        plain: 'DIM 9: [Particelle Identiche] (N particelle interagenti): P_ij, Autovalori ±1, [P, H] = 0, Simmetrico/Antisimmetrico, Pauli/Slater + Regola Singoletto/Tripletto <-> ℓ Pari/Dispari (Scambio => (-1)^ℓ)',
        html: String.raw`<b>DIM 9:</b> <span class="br">[Particelle Identiche]</span> <em>(N particelle interagenti)</em>: \(P_{ij}\), Autovalori \(\pm 1\), \([P,H]=0\), Simmetrico/Antisimmetrico, Pauli/Slater + Regola Singoletto/Tripletto &lt;-&gt; \(\ell\) Pari/Dispari (Scambio =&gt; \((-1)^{\ell}\))`,
      },
      {
        id: 10,
        part: 2,
        title: 'DIM 10',
        plain: 'DIM 10: [Th. di Hellmann-Feynman] + Notazione spettroscopica: dE_n/dλ = <n|∂H/∂λ|n>',
        html: String.raw`<b>DIM 10:</b> <span class="br">[Th. di Hellmann-Feynman]</span> + Notazione spettroscopica: \(\frac{dE_n}{d\lambda} = \langle n\,|\,\frac{\partial H}{\partial \lambda}\,|\,n\rangle\)`,
      },
      {
        id: 11,
        part: 2,
        title: 'DIM 11',
        plain: 'DIM 11: Correzioni Relativistiche: H_MV, H_D, [Spin-Orbita] H_SO (completo) + struttura fine dell\'idrogeno',
        html: String.raw`<b>DIM 11:</b> Correzioni Relativistiche: \(H_{MV}\), \(H_D\), <span class="br">[Spin-Orbita]</span> \(H_{SO}\) (completo) + struttura fine dell&rsquo;idrogeno`,
      },
      {
        id: 12,
        part: 2,
        title: 'DIM 12',
        plain: 'DIM 12: [TDPT] - Variazione delle Costanti -> c_n(t); Transizioni (Risonanza -> emissione e assorbimento risonante + identificazione della [Pulsazione di Bohr]) => Perturbazione Costante e [Periodica]; Passaggio al [Continuo] fino alla [Regola d\'Oro di Fermi]; τ e Γ',
        html: String.raw`<b>DIM 12:</b> <span class="br">[TDPT]</span> - Variazione delle Costanti -&gt; \(c_n(t)\); <em>Transizioni (Risonanza -&gt; emissione e assorbimento risonante + identificazione della <span class="br">[Pulsazione di Bohr]</span>)</em> =&gt; Perturbazione Costante e <span class="br">[Periodica]</span>; Passaggio al <span class="br">[Continuo]</span> fino alla <span class="br">[Regola d&rsquo;Oro di Fermi]</span>; \(\tau\) e \(\Gamma\)`,
      },

      {
        id: 13,
        part: 3,
        title: 'DIM 13',
        plain: 'DIM 13: Spin: Zeeman (normale), Interazione con campo EM (campo B uniforme), Spin 1/2 (spinori di Pauli), Esperimento di Stern-Gerlach + Stark',
        html: String.raw`<b>DIM 13:</b> Spin: Zeeman (normale), Interazione con campo EM (campo \(B\) uniforme), Spin \(\tfrac12\) (spinori di Pauli), Esperimento di Stern-Gerlach + Stark`,
      },
      {
        id: 14,
        part: 3,
        title: 'DIM 14',
        plain: 'DIM 14: Eq. di Schrödinger in 3D: separazione variabili + OA 3D + Particella Libera 3D',
        html: `<b>DIM 14:</b> Eq. di Schrödinger in 3D: separazione variabili + OA 3D + Particella Libera 3D`,
      },
      {
        id: 15,
        part: 3,
        title: 'DIM 15',
        plain: 'DIM 15: Regressioni Matematiche fino a [->] Momenti Angolari: commutatori, coordinate sferiche, armoniche sferiche, rappresentazioni matriciali + generatori di rotazioni/traslazioni; passaggio fisico + matematico a [Spin]',
        html: `<b>DIM 15:</b> Regressioni Matematiche fino a <span class="br">[->]</span> Momenti Angolari: commutatori, coordinate sferiche, armoniche sferiche, rappresentazioni matriciali + generatori di rotazioni/traslazioni; passaggio fisico + matematico a <span class="br">[Spin]</span>`,
      },
      {
        id: 16,
        part: 3,
        title: 'DIM 16',
        plain: 'DIM 16: Potenziali centrali; Atomo di idrogeno (Coulombiano): soluzione (radiale) con Kummer/Laplace',
        html: `<b>DIM 16:</b> Potenziali centrali; Atomo di idrogeno (Coulombiano): soluzione (radiale) con Kummer/Laplace`,
      },
      {
        id: 17,
        part: 3,
        title: 'DIM 17',
        plain: 'DIM 17: Buche di Potenziale: pareti finite e infinite (richiami a stati legati/diffusione, parità)',
        html: `<b>DIM 17:</b> Buche di Potenziale: pareti finite e infinite (richiami a stati legati/diffusione, parità)`,
      },
      {
        id: 18,
        part: 3,
        title: 'DIM 18',
        plain: 'DIM 18: Limiti della classica + Esperimenti: Corpo Nero (BB), Effetto Fotoelettrico, [Compton (metodo covariante)] (risoluzione completa + significato fisico), Atomo di Bohr, spettri atomici, Doppia Fenditura, esperimento con elettroni, analogia ottica-meccanica',
        html: `<b>DIM 18:</b> Limiti della classica + Esperimenti: Corpo Nero (BB), Effetto Fotoelettrico, <span class="br">[Compton (metodo covariante)]</span> (risoluzione completa + significato fisico), Atomo di Bohr, spettri atomici, Doppia Fenditura, esperimento con elettroni, analogia ottica-meccanica`,
      },
    ];

    // English scientific catalog. The Italian source remains the canonical course outline;
    // this catalog changes only the labels shown by the interface.
    const TIMELINE_EN = {
      'p1-01': ['1) Experiments and introduction', 'Complete experiments and introduction'],
      'p1-02': ['2) Optics-mechanics analogies', 'Double-slit experiment'],
      'p1-03': ['3) Gaussian wave packets', 'TISE/TDSE and introduction'],
      'p1-04': ['4) Continuity and probability conservation', ''],
      'p1-05': ['5) Properties and expectation values', ''],
      'p1-06': ['6) Ehrenfest theorem', ''],
      'p1-07': ['7) Foundations: calculations and expectation values', ''],
      'p1-08': ['8) One-dimensional problems: potential well', 'Generic potential and free particle'],
      'p1-09': ['9) Potential step and barrier', 'Optical analogy'],
      'p1-10': ['10) Further potential-well problems', ''],
      'p1-11a': ['11) Quantum and classical harmonic oscillators', 'Quantum versus classical description'],
      'p1-11b': ['11) Quantum and classical harmonic oscillators', 'Mathematical foundations'],
      'p1-12': ['12) Operator formulation of the harmonic oscillator', 'Matrix notation'],
      'p1-13': ['13) Postulates', ''],
      'p1-14a': ['14) Compatible observables', ''],
      'p1-14b': ['14) Optical analogy', ''],
      'p1-15': ['15) Uncertainty principle', ''],
      'p1-16': ['16) Commutator calculations', ''],
      'p1-17a': ['17) Angular momentum', 'Introduction'],
      'p1-17b': ['17) Spherical harmonics', 'Coordinate representation and extensions'],
      'p1-18': ['18) Time evolution', ''],
      'p1-19': ['19) Conservation laws and continuous symmetries', 'Direct product'],
      'p1-20a': ['20) Central potentials', ''],
      'p1-20b': ['20) Coulomb potential and Kummer equation', ''],
      'p1-21a': ['21) Zeeman effect', ''],
      'p1-21b': ['21) Stern-Gerlach experiment and spin', ''],
      'p1-21c': ['21) Non-interacting particles', 'Introduction'],
      'p1-22': ['22) Three-dimensional Schrödinger equation', 'Free particle and harmonic oscillator'],
      'p2-23a': ['23) Addition of angular momenta', 'General composition'],
      'p2-23b': ['23) Addition of angular momenta', 'Two fermions'],
      'p2-24': ['24) Identical particles', ''],
      'p2-25a': ['25) Time-independent perturbation theory', 'Non-degenerate case'],
      'p2-25b': ['25) Time-independent perturbation theory', 'Degenerate case'],
      'p2-26': ['26) Fine structure', 'Relativistic corrections'],
      'p2-27': ['27) Hellmann-Feynman theorem', ''],
      'p2-28a': ['28) Time-dependent perturbation theory', 'TDPT'],
      'p2-28b': ['28) Time-dependent perturbation theory', 'Constant and periodic perturbations; resonance'],
      'p2-28c': ['28) Continuum limit', 'Conclusion'],
    };

    const GLOSSARY_EN = [
      ['Ehrenfest theorem', 'Relation between quantum evolution and expectation values, forming a bridge to classical mechanics.'],
      ['Continuity equation', 'Continuity equation for probability density and probability current.'],
      ['Uncertainty principle', 'The ΔxΔp bound and its connection with commutators.'],
      ['Barrier and step', 'Reflection and transmission in one dimension, with optical analogies.'],
      ['Operators', 'Operator notation, matrix representations, and postulates.'],
      ['Compatible observables', 'Commutation, simultaneous measurements, and a common eigenbasis.'],
      ['Angular momentum', 'Angular-momentum operators, spherical harmonics, and the |l,m⟩ basis.'],
      ['Coulomb potential and Kummer equation', 'Solution of the hydrogenic problem using special functions.'],
      ['Stern-Gerlach experiment', 'Spin quantization and discrete measurement outcomes.'],
      ['Identical particles', 'Bosonic and fermionic symmetrization of many-particle states.'],
      ['Time-independent perturbation theory', 'Non-degenerate and degenerate cases.'],
      ['TDPT', 'Time-dependent perturbations, transitions, resonance, and limiting cases.'],
    ];

    const BOSS_HTML_EN = {
      0: String.raw`<b>DIM 0 (Foundations):</b> Postulates and solution of the TDSE/TISE: 1. Schrödinger equation and superposition principle, 2. Measurement and possible outcomes, hence observables, 3. Probability of a measurement outcome (Born rule), 4. Expectation value of an observable, 5. Symmetrized products, 6. Wave-function reduction (collapse of the wave function)`,
      1: String.raw`<b>DIM 1:</b> <span class="br">[Global and local conservation of probability]</span> <em>(Hermiticity of \(H\) and the <span class="br">[continuity equation]</span>) (through \(\vec{j}\) and the Gauss-Green theorem)</em>`,
      2: String.raw`<b>DIM 2:</b> <span class="br">[Heisenberg uncertainty relation]</span> <em>(derived from commutators)</em>: \((\Delta A)^2(\Delta B)^2 \ge \frac{1}{4}\,|\langle [A,B]\rangle|^2\), with \(A=x\), \(B=p\). Identify the minimum-uncertainty condition <em>(equality)</em> and discuss the Gaussian wave packet as a minimum-uncertainty state.`,
      3: String.raw`<b>DIM 3:</b> <span class="br">[Compatible observables]</span> &lt;=&gt; \([A,B]=0\) (<span class="br">[commuting operators]</span>), in both the non-degenerate and degenerate cases.`,
      4: String.raw`<b>DIM 4:</b> Expectation values and the <span class="br">[Ehrenfest theorem]</span>, including \(\frac{d\langle x\rangle}{dt}\) and \(\frac{d\langle p\rangle}{dt}\); time evolution of operators in the Schrödinger, Heisenberg, and interaction pictures; symmetries and conservation laws, with generators of translations and rotations.`,
      5: String.raw`<b>DIM 5:</b> Physical considerations <em>(energy and potential)</em>; generic potential profile and the <span class="br">[free particle]</span> (eigenfunctions of \(\hat p\)); quantum-classical comparison; potential <span class="br">[step]</span>, <span class="br">[barrier]</span>, and <span class="br">[finite/infinite well]</span>; forms of \(\psi\), boundary conditions, and \(R\), \(T\) from probability current; optical analogy, <span class="br">[parity]</span>, bound states, and scattering states.`,
      6: String.raw`<b>DIM 6:</b> Physical considerations <em>(energy and potential)</em>; quantum-classical comparison; <span class="br">[operator method for the harmonic oscillator]</span>: \(a, a^\dagger, N\), spectrum, and ladder construction.`,
      7: String.raw`<b>DIM 7:</b> <span class="br">[Time-independent perturbation theory]</span>: <span class="br">[non-degenerate case]</span> \(E^{(1)},\ |\psi^{(1)}\rangle,\ E^{(2)}\); <span class="br">[degenerate case]</span>, secular equation, and diagonalization in \(S_n\).`,
      8: String.raw`<b>DIM 8:</b> <span class="br">[Addition of general angular momenta]</span> \(J = J_1 + J_2\): coupled and uncoupled bases, Clebsch-Gordan coefficients, and ladder construction; example of two fermions with \(\tfrac12 + \tfrac12\), with triplet and singlet states constructed using \(J_-\).`,
      9: String.raw`<b>DIM 9:</b> <span class="br">[Identical particles]</span> <em>(N interacting particles)</em>: \(P_{ij}\), eigenvalues \(\pm 1\), \([P,H]=0\), symmetric and antisymmetric states, Pauli principle, and Slater determinants; singlet/triplet rule &lt;-&gt; even/odd \(\ell\), since exchange gives \((-1)^{\ell}\).`,
      10: String.raw`<b>DIM 10:</b> <span class="br">[Hellmann-Feynman theorem]</span> and spectroscopic notation: \(\frac{dE_n}{d\lambda} = \langle n\,|\,\frac{\partial H}{\partial \lambda}\,|\,n\rangle\).`,
      11: String.raw`<b>DIM 11:</b> Relativistic corrections: \(H_{MV}\), \(H_D\), and the complete <span class="br">[spin-orbit]</span> contribution \(H_{SO}\); fine structure of hydrogen.`,
      12: String.raw`<b>DIM 12:</b> <span class="br">[TDPT]</span>: variation of the constants and the amplitudes \(c_n(t)\); transitions and resonance, including resonant emission and absorption and identification of the <span class="br">[Bohr angular frequency]</span>; constant and <span class="br">[periodic]</span> perturbations; transition to the <span class="br">[continuum]</span> through <span class="br">[Fermi's golden rule]</span>; \(\tau\) and \(\Gamma\).`,
      13: String.raw`<b>DIM 13:</b> Spin: normal Zeeman effect, interaction with an electromagnetic field and a uniform \(B\) field, spin \(\tfrac12\) and Pauli spinors, Stern-Gerlach experiment, and Stark effect.`,
      14: String.raw`<b>DIM 14:</b> Schrödinger equation in three dimensions: separation of variables, three-dimensional harmonic oscillator, and three-dimensional free particle.`,
      15: String.raw`<b>DIM 15:</b> Mathematical foundations leading to angular momentum: commutators, spherical coordinates, spherical harmonics, matrix representations, and generators of rotations and translations; physical and mathematical transition to <span class="br">[spin]</span>.`,
      16: String.raw`<b>DIM 16:</b> Central potentials and the hydrogen atom with a Coulomb potential: radial solution using the Kummer or Laplace method.`,
      17: String.raw`<b>DIM 17:</b> Potential wells with finite and infinite walls, including bound and scattering states and parity.`,
      18: String.raw`<b>DIM 18:</b> Limits of classical physics and foundational experiments: black-body radiation, photoelectric effect, <span class="br">[Compton scattering by the covariant method]</span> with complete derivation and physical interpretation, Bohr atom, atomic spectra, double-slit experiment with electrons, and the optics-mechanics analogy.`,
    };

    if(IS_EN){
      for(const block of TIMELINE){
        const translated = TIMELINE_EN[block.id];
        if(!translated) continue;
        block.title = translated[0];
        block.subtitle = translated[1];
        block.path = `${block.part} › ${translated[0]}${translated[1] ? ` › ${translated[1]}` : ''}`;
      }
      GLOSSARY.forEach((entry, index) => {
        const translated = GLOSSARY_EN[index];
        if(!translated) return;
        entry.term = translated[0];
        entry.desc = translated[1];
      });
      BOSS_DIMS.forEach(dim => {
        if(BOSS_HTML_EN[dim.id]) dim.html = BOSS_HTML_EN[dim.id];
      });
    }




    // =========================
    // State
    // =========================

    const STORAGE_KEY = 'mq_game_tree_jukebox_v3';
    const STORAGE_KEY_FALLBACK = 'mq_game_tree_jukebox_v2';

    const DEFAULT_STATE = {
      v: 3,
      completed: {},   // { blockId: true }
      maxSeen: {},     // { blockId: maxIndex }
      coins: { silver: 0, gold: 0 },
      achievements: {},
      jukeboxUnlocked: false,
      eggFound: false,
      bossUnlockedOnce: false,
      boss: { done: {} },
      // Sblocca la traccia finale (Classical Pack) quando completi tutte le DIM della bossfight.
      bossRewardUnlocked: false,
      lastPlayed: null,
      steps: 0,
      lastToastAt: 0,
      sfxOn: true,
    };

    function loadState(){
      try{
        const raw = localStorage.getItem(STORAGE_KEY);
        if(!raw) return structuredClone(DEFAULT_STATE);
        const s = JSON.parse(raw);
        return { ...structuredClone(DEFAULT_STATE), ...s, coins: { ...structuredClone(DEFAULT_STATE.coins), ...(s.coins||{}) } };
      }catch(e){
        return structuredClone(DEFAULT_STATE);
      }
    }
    function saveState(){
      try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }catch(e){}
    }

    let state = loadState();

    // =========================
    // DOM
    // =========================

    const $ = (q, el=document) => el.querySelector(q);
    const $$ = (q, el=document) => Array.from(el.querySelectorAll(q));

    const listP1 = $('#listP1');
    const listP2 = $('#listP2');

    const statDone = $('#statDone');
    const statTotal = $('#statTotal');
    const statTracks = $('#statTracks');
    const statBoss = $('#statBoss');
    const statPct = $('#statPct');
    const progressFill = $('#progressFill');

    const p1DoneEl = $('#p1Done');
    const p1TotalEl = $('#p1Total');
    const p2DoneEl = $('#p2Done');
    const p2TotalEl = $('#p2Total');

    const wallGrid = $('#wallGrid');

    const btnExpandAll = $('#btnExpandAll');
    const btnCollapseAll = $('#btnCollapseAll');
    const btnReset = $('#btnReset');
    const btnMainIndex = $('#btnMainIndex');

    const btnGlossario = $('#btnGlossario');
    const btnAchievements = $('#btnAchievements');
    const btnJukebox = $('#btnJukebox');
    const jukeboxDot = $('#jukeboxDot');
    const btnWallet = $('#btnWallet');
    const btnSfx = $('#btnSfx');
    const sfxIcon = $('#sfxIcon');

    const btnBoss = $('#btnBoss');
    const bossDot = $('#bossDot');

    const viewerModal = $('#viewerModal');
    const vTitle = $('#vTitle');
    const vPath = $('#vPath');
    const vThumbList = $('#vThumbList');
    const vImg = $('#vImg');
    const vCap = $('#vCap');
    const vIdx = $('#vIdx');
    const vTot = $('#vTot');
    const vPrev = $('#vPrev');
    const vNext = $('#vNext');
    const vClose = $('#vClose');
    const vZoom = $('#vZoom');
    const vMark = $('#vMark');
    const vReward = $('#vReward');
    const vHint = $('#vHint');

    const zoomModal = $('#zoomModal');
    const zImg = $('#zImg');
    const zClose = $('#zClose');

    const glossModal = $('#glossModal');
    const glossList = $('#glossList');
    const glossSearch = $('#glossSearch');
    const glossClose = $('#glossClose');

    const achModal = $('#achModal');
    const achList = $('#achList');
    const achClose = $('#achClose');

    const walletModal = $('#walletModal');
    const walletClose = $('#walletClose');
    const btnConvert = $('#btnConvert');
    const convertHint = $('#convertHint');

    const jukeboxModal = $('#jukeboxModal');
    const trackList = $('#trackList');
    const jbClose = $('#jbClose');
    const jbStop = $('#jbStop');
    const nowPlaying = $('#nowPlaying');
    const eggPanel = $('#eggPanel');
    const btnKonami = $('#btnKonami');

    const toastEl = $('#toastEl');
    const toastTitle = $('#toastTitle');
    const toastMsg = $('#toastMsg');
    const toastClose = $('#toastClose');

    const fab = $('#fab');
    const btnToTop = $('#btnToTop');
    const btnToBottom = $('#btnToBottom');
    const btnMainIndexFooter = $('#btnMainIndexFooter');
    const btnCompleteAll = $('#btnCompleteAll');
    const btnBossFooter = $('#btnBossFooter');

    const brandHome = $('#brandHome');

    const bossIntro = $('#bossIntro');
    const bossChipWall = $('#bossChipWall');

    // Boss modal elements
    const bossModal = $('#bossModal');
    const bossClose = $('#bossClose');
    const bossList = $('#bossList');
    const bossHPFill = $('#bossHPFill');
    const bossHPText = $('#bossHPText');
    const bossHintText = $('#bossHintText');
    const bossRandomBtn = $('#bossRandomBtn');
    const bossResetBtn = $('#bossResetBtn');
    const bossBackHome = $('#bossBackHome');
    const bossScrollTop = $('#bossScrollTop');

    const bossChallenge = $('#bossChallenge');
    const challengeTitle = $('#challengeTitle');
    const challengeText = $('#challengeText');
    const challengeClose = $('#challengeClose');
    const challengeStartBtn = $('#challengeStartBtn');
    const challengeTimer = $('#challengeTimer');
    const challengeDoneBtn = $('#challengeDoneBtn');


    // Coin HUD
    const silverBtn = $('#silverBtn');
    const goldBtn = $('#goldBtn');
    const silverCoin = $('#silverCoin');
    const goldCoin = $('#goldCoin');
    const silverBurst = $('#silverBurst');
    const goldBurst = $('#goldBurst');
    const silverCountEl = $('#silverCount');
    const goldCountEl = $('#goldCount');

    // Audio
    const audio = $('#audio');

    // Bossfight music (auto-play on enter; toggle inside Bossfight)
    // Riusa un file gia presente nel progetto (traccia IV). Puoi cambiarlo se vuoi.
    const BOSS_MUSIC_FILE = '../../audio/1BF-haween-bgmeinherjar-421376_NJNZJFZh.mp3';
    const BOSS_MUSIC_LABEL = 'Bossfight Theme';
    let bossMusicBtn = null;

    // Viewer state
    let currentBlock = null;
    let currentIndex = 0;

    // =========================
    // Helpers
    // =========================

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function clamp(v,min,max){ return Math.max(min, Math.min(max, v)); }

    function toastShow(title, msg){
      toastTitle.textContent = title;
      toastMsg.textContent = msg;
      toastEl.classList.add('show');
      state.lastToastAt = Date.now();
      saveState();
    }
    function toastHide(){ toastEl.classList.remove('show'); }

    // v2-compat: allow calling toast('msg')
    function toast(msg, title=''){
      const m = (msg ?? '').toString();
      const t = (title && String(title).trim()) ? String(title).trim() : 'MQ Quest';
      toastShow(t, m);
    }


    function openModal(el){ el.classList.add('show'); }
    function closeModal(el){ el.classList.remove('show'); }

    

// Page scroll lock (iOS-safe) for modals that must capture scroll (Bossfight)
let __scrollLockDepth = 0;
let __scrollLockY = 0;

function lockPageScroll(){
  __scrollLockDepth += 1;
  if(__scrollLockDepth > 1) return;

  __scrollLockY = window.scrollY || window.pageYOffset || 0;
  document.documentElement.classList.add('modal-lock');
  document.body.classList.add('modal-lock');

  // iOS-friendly lock
  document.body.style.position = 'fixed';
  document.body.style.top = `-${__scrollLockY}px`;
  document.body.style.left = '0';
  document.body.style.right = '0';
  document.body.style.width = '100%';
}

function unlockPageScroll(){
  if(__scrollLockDepth <= 0) return;
  __scrollLockDepth -= 1;
  if(__scrollLockDepth > 0) return;

  document.documentElement.classList.remove('modal-lock');
  document.body.classList.remove('modal-lock');

  document.body.style.position = '';
  document.body.style.top = '';
  document.body.style.left = '';
  document.body.style.right = '';
  document.body.style.width = '';

  window.scrollTo(0, __scrollLockY);
}
function humanLabel(file){
      // 12.webp -> Pag. 12 / Page 12
      const m = /^([0-9]+)\.webp$/i.exec(file);
      if(m) return `${L('Pag.', 'Page')} ${m[1]}`;
      const v = /^([0-9]+)_p([12])t0?([12])\.webp$/i.exec(file);
      if(v){
        const n = v[1];
        const part = v[2];
        const t = v[3];
        return `${L('Pag.', 'Page')} ${n} · ${L('parte', 'part')} ${t}/2`;
      }
      return file;
    }

    // =========================
    // MathJax helper (LaTeX in bossfight)
    // =========================
    function typesetMath(rootEl){
      const MJ = window.MathJax;
      if(!MJ || typeof MJ.typesetPromise !== 'function') return;
      // typesetPromise expects elements array; guard to avoid throwing in older versions
      try{
        MJ.typesetPromise([rootEl]).catch(()=>{});
      }catch(e){
        // ignore
      }
    }

    function blockReward(block){
      const n = block.files.length;
      const silver = 6 + Math.ceil(n/3); // silver easy
      // gold mostly through milestones; small random via drop chance
      return { silver, gold: 0 };
    }

    // =========================
    // Coin system
    // =========================

    const GOLD_DROP_CHANCE_PER_SILVER = 0.03;
    const CONVERT_COST_SILVER = 100;

    function spin(coinEl, gold=false){
      if(reducedMotion) return;
      coinEl.classList.remove('coin-spin','coin-spin-gold');
      void coinEl.offsetWidth;
      coinEl.classList.add(gold ? 'coin-spin-gold' : 'coin-spin');
    }

    function burst(burstEl){
      if(reducedMotion) return;
      burstEl.innerHTML = '';
      const n = 14;
      for(let i=0;i<n;i++){
        const p = document.createElement('span');
        const angle = (Math.PI*2) * (i/n);
        const radius = 26 + Math.random()*18;
        const dx = Math.cos(angle)*radius;
        const dy = Math.sin(angle)*radius;
        p.style.setProperty('--dx', dx.toFixed(1)+'px');
        p.style.setProperty('--dy', dy.toFixed(1)+'px');
        p.style.animationDelay = (Math.random()*70)+'ms';
        burstEl.appendChild(p);
      }
    }

    function refreshCoins(){
      silverCountEl.textContent = state.coins.silver;
      goldCountEl.textContent = state.coins.gold;
      const canConvert = state.coins.silver >= CONVERT_COST_SILVER;
      btnConvert.disabled = !canConvert;
      convertHint.textContent = canConvert
        ? L('Pronto.', 'Ready.')
        : L(`Ti mancano ${Math.max(0, CONVERT_COST_SILVER - state.coins.silver)} Silver.`, `${Math.max(0, CONVERT_COST_SILVER - state.coins.silver)} more Silver required.`);
    }


    // =========================
    // SFX (UI click sounds)
    // =========================
    let _sfxCtx = null;
    function _ensureSfx(){
      if(!state.sfxOn) return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return null;
      if(!_sfxCtx) _sfxCtx = new AC();
      if(_sfxCtx.state === 'suspended') _sfxCtx.resume();
      return _sfxCtx;
    }
    function _beep(freq=660, dur=0.03, type='square', gain=0.035){
      const ctx = _ensureSfx();
      if(!ctx) return;
      const t0 = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    }
    function sfxClick(){ _beep(740, 0.028, 'square', 0.03); }
    function sfxConfirm(){ _beep(520, 0.03, 'sine', 0.03); _beep(780, 0.03, 'sine', 0.03); }
    function sfxSuccess(){ _beep(880, 0.03, 'sine', 0.035); setTimeout(()=>_beep(1170,0.04,'sine',0.03),45); }

    // Auto-click SFX on most UI controls (best-effort)
    document.addEventListener('click', (e)=>{
      const t = e.target;
      if(!t) return;
      // avoid double-sfx for audio controls or slider drags
      if(t.closest('.jukebox-controls')) return;
      if(t.closest('summary')){ sfxClick(); return; }
      if(t.closest('button') || t.closest('a') || t.closest('.pill') || t.closest('.chip') || t.closest('.block-card')){
        sfxClick();
      }
    }, true);

    // Compatibility aliases (v2/v3)
    function updateCoins(){ refreshCoins(); }
    function unlockTrack(trackId){
      // Tracks are normally derived from progress; this helper is used for boss unlock.
      if(trackId === 't6'){
        state.bossRewardUnlocked = true;
        saveState();
        renderJukebox();
        toastShow('Jukebox', L('Traccia finale sbloccata: Classical Pack', 'Final track unlocked: Classical Pack'));
        return;
      }
      // Generic: just re-render + toastEl
      renderJukebox();
      const tr = TRACKS.find(t=>t.id===trackId);
      if(tr) toast(L(`Traccia sbloccata: ${tr.label}`, `Track unlocked: ${tr.label}`));
    }

    function earnSilver(amount, reason=''){
      const n = Math.max(0, Math.floor(amount||0));
      if(!n) return { silver:0, gold:0 };
      let goldDrops = 0;
      for(let i=0;i<n;i++) if(Math.random() < GOLD_DROP_CHANCE_PER_SILVER) goldDrops++;

      state.coins.silver += n;
      if(goldDrops>0) state.coins.gold += goldDrops;
      saveState();

      spin(silverCoin,false);
      burst(silverBurst);
      if(goldDrops>0){ spin(goldCoin,true); burst(goldBurst); }
      refreshCoins();

      if(reason){
        if(goldDrops>0) toastShow('QC + reward', L(`${reason} · +${n} Silver · +${goldDrops} Gold (drop raro)`, `${reason} · +${n} Silver · +${goldDrops} Gold (rare drop)`));
        else toastShow('QC + reward', `${reason} · +${n} Silver`);
      }
      return { silver:n, gold:goldDrops };
    }

    function earnGold(amount, reason=''){
      const n = Math.max(0, Math.floor(amount||0));
      if(!n) return;
      state.coins.gold += n;
      saveState();
      spin(goldCoin,true);
      burst(goldBurst);
      refreshCoins();
      if(reason) toastShow('QC Gold', `${reason} · +${n} Gold`);
    }

    function convertSilverToGold(){
      if(state.coins.silver < CONVERT_COST_SILVER) return;
      state.coins.silver -= CONVERT_COST_SILVER;
      state.coins.gold += 1;
      saveState();
      spin(goldCoin,true);
      burst(goldBurst);
      refreshCoins();
      toastShow(L('Conversione', 'Conversion'), `-100 Silver → +1 Gold`);
      renderAll();
    }

    // =========================
    // Achievements
    // =========================

    const ACH = [
      { id:'firstBlock', title:L('Primo blocco', 'First block'), desc:L('Completa 1 blocco.', 'Complete one block.'), check: s => completedCount(s) >= 1, reward: () => ({silver: 20, gold:0}) },
      { id:'eight', title:L('8 blocchi', 'Eight blocks'), desc:L('Arriva a 8 blocchi completati.', 'Complete eight blocks.'), check: s => completedCount(s) >= 8, reward: () => ({silver: 40, gold:1}) },
      { id:'p1done', title:'P1 clear', desc:L('Completa tutti i 28 blocchi di P1.', 'Complete all 28 P1 blocks.'), check: s => p1Done(s) >= p1Total(), reward: () => ({silver: 60, gold:5}) },
      { id:'p2done', title:'P2 clear', desc:L('Completa tutti i blocchi di P2.', 'Complete all P2 blocks.'), check: s => p2Done(s) >= p2Total(), reward: () => ({silver: 60, gold:5}) },
      { id:'fullclear', title:'Full clear', desc:L('Completa tutti i blocchi (P1+P2).', 'Complete every P1 and P2 block.'), check: s => completedCount(s) >= TOTAL_BLOCKS, reward: () => ({silver: 100, gold:5}) },
      { id:'egg', title:'Easter egg', desc:L('Trova la traccia segreta.', 'Find the secret track.'), check: s => !!s.eggFound, reward: () => ({silver: 25, gold:2}) },
    ];

    function grantAchievement(id){
      if(state.achievements[id]) return;
      const a = ACH.find(x=>x.id===id);
      if(!a) return;
      state.achievements[id] = { at: Date.now() };
      saveState();
      const r = a.reward();
      if(r.silver) earnSilver(r.silver, `Achievement: ${a.title}`);
      if(r.gold) earnGold(r.gold, `Achievement: ${a.title}`);
    }

    function checkAchievements(){
      for(const a of ACH){
        if(!state.achievements[a.id] && a.check(state)){
          grantAchievement(a.id);
        }
      }
    }

    // =========================
    // Progress helpers
    // =========================

    function completedCount(s=state){ return Object.keys(s.completed).length; }

    function p1Total(){ return TIMELINE.filter(b=>b.part==='P1').length; }
    function p2Total(){ return TIMELINE.filter(b=>b.part==='P2').length; }

    function p1Done(s=state){
      const p1Ids = new Set(TIMELINE.filter(b=>b.part==='P1').map(b=>b.id));
      return Object.keys(s.completed).filter(id=>p1Ids.has(id)).length;
    }
    function p2Done(s=state){
      const p2Ids = new Set(TIMELINE.filter(b=>b.part==='P2').map(b=>b.id));
      return Object.keys(s.completed).filter(id=>p2Ids.has(id)).length;
    }

    function isBlockDone(id){ return !!state.completed[id]; }

    function unlockJukeboxIfNeeded(){
      if(state.jukeboxUnlocked) return;
      if(completedCount() >= 1){
        state.jukeboxUnlocked = true;
        saveState();
        toastShow(L('Sblocco', 'Unlocked'), L('Hai sbloccato il Jukebox 🎧', 'You unlocked the Jukebox 🎧'));
      }
    }

    function trackUnlocked(track){
      if(track.requiresBossAccess) return canEnterBoss() || !!state.bossUnlockedOnce;
      if(track.requiresBoss) return !!state.bossRewardUnlocked;
      if(track.requiresEgg){
        const baseUnlocked = TRACKS.filter(t=>!t.requiresEgg && !t.requiresBoss && !t.requiresBossAccess && !t.hidden).every(t=>trackUnlocked(t));
        return baseUnlocked && !!state.eggFound;
      }
      return completedCount() >= track.unlockBlocks;
    }

    function unlockedTracksCount(){
      return TRACKS.filter(trackUnlocked).length;
    }

    function canEnterBoss(){
      const allDone = completedCount() >= TOTAL_BLOCKS;
      const hasGold = state.coins.gold >= 15;
      return allDone && (state.bossUnlockedOnce || hasGold);
    }

    // =========================
    // Rendering
    // =========================

    function makeBlockCard(block){
      const done = isBlockDone(block.id);
      const reward = blockReward(block);
      const hasSplit = block.files.some(f=>/_p[12]t0?[12]\.webp$/i.test(f));

      const el = document.createElement('details');
      el.className = 'block';
      el.dataset.blockId = block.id;
      el.innerHTML = `
        <summary class="block-sum">
          <span class="pill ${done?'done':''}"><span class="chk"></span><span>${block.key}</span><small>${block.pages}</small></span>
          <span class="btitle">
            <strong>${escapeHtml(block.title)}</strong>
            <span>${escapeHtml(block.subtitle || '-')}</span>
          </span>
          <span class="bmeta">
            <span class="chip"><b>${block.files.length}</b><span>img</span></span>
            <span class="chip"><b>+${reward.silver}</b><span>Silver</span></span>
            ${hasSplit ? `<span class="chip" title="${L('Contiene pagine divise in 2', 'Contains pages split into two images')}">½</span>` : ''}
            <span class="chip" style="${done?'border-color:rgba(57,217,138,.45);background:rgba(57,217,138,.10);':''}">
              <b>${done ? 'DONE' : 'TODO'}</b>
            </span>
          </span>
        </summary>
        <div class="block-body">
          <div class="block-actions">
            <div class="left">
              <button class="btn" data-action="open" title="${L('Apri viewer (prima pagina)', 'Open viewer at the first page')}"><span class="dot"></span><span>${L('Apri viewer', 'Open viewer')}</span></button>
              <button class="btn" data-action="mark" title="${L('Segna completato', 'Mark as completed')}"><span class="dot ok"></span><span>${L('Completa', 'Complete')}</span></button>
            </div>
            <div class="muted">${escapeHtml(block.path)}</div>
          </div>
          <div class="thumbs" data-thumbs="${block.id}"></div>
          <div class="muted"><em>Tip:</em> ${L('clicca una miniatura per aprire la pagina in grande. Arrivando all’ultima pagina si completa automaticamente.', 'select a thumbnail to open the full-size page. Reaching the last page automatically completes the block.')}</div>
        </div>
      `;

      // On open: lazy-generate thumbnails once
      el.addEventListener('toggle', ()=>{
        if(!el.open) return;
        const box = el.querySelector(`[data-thumbs="${block.id}"]`);
        if(box && !box.dataset.ready){
          box.dataset.ready = '1';
          buildThumbnails(block, box);
        }
      });

      // Buttons
      el.addEventListener('click', (ev)=>{
        const btn = ev.target.closest('button');
        if(!btn) return;
        const act = btn.dataset.action;
        if(act==='open'){
          ev.preventDefault();
          openViewer(block.id, 0);
        }
        if(act==='mark'){
          ev.preventDefault();
          markBlockDone(block.id, btn);
        }
      });

      return el;
    }

    function buildThumbnails(block, container){
      // Caricamento "a batch" + lazy reale: evita freeze con immagini molto grandi
      const files = block.files;
      const total = files.length;

      const isMobile = window.matchMedia && window.matchMedia('(max-width: 620px)').matches;
      const batchSize = isMobile ? 4 : 6;

      const TINY = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';

      // IntersectionObserver globale: assegna la src vera solo quando entra in viewport
      if(!window.__thumbIO){
        window.__thumbIO = new IntersectionObserver((entries, obs)=>{
          for(const e of entries){
            if(!e.isIntersecting) continue;
            const img = e.target;
            const src = img.dataset.src;
            if(src){
              img.src = src;
              img.removeAttribute('data-src');
            }
            obs.unobserve(img);
          }
        }, { root: null, rootMargin: '160px', threshold: 0.01 });
      }
      const io = window.__thumbIO;

      let loaded = 0;
      container.innerHTML = '';

      function createThumb(i){
        const file = files[i];

        const t = document.createElement('div');
        t.className = 'thumb';
        t.tabIndex = 0;
        t.dataset.blockId = block.id;
        t.dataset.index = String(i);

        const img = document.createElement('img');
        img.loading = 'lazy';
        img.decoding = 'async';
        img.alt = humanLabel(file);
        img.src = TINY;
        img.dataset.src = `img/${file}`;
        img.setAttribute('fetchpriority','low');
        io.observe(img);

        const cap = document.createElement('div');
        cap.className = 'cap';
        cap.textContent = humanLabel(file);

        const badge = document.createElement('div');
        badge.className = 'badge';
        badge.textContent = `${i+1}/${files.length}`;

        t.appendChild(img);
        t.appendChild(cap);
        t.appendChild(badge);

        t.addEventListener('click', ()=> openViewer(block.id, i));
        t.addEventListener('keydown', (e)=>{
          if(e.key==='Enter' || e.key===' '){ e.preventDefault(); openViewer(block.id, i); }
        });

        container.appendChild(t);
      }

      function createMoreTile(){
        const remaining = total - loaded;
        if(remaining <= 0) return null;

        const t = document.createElement('div');
        t.className = 'thumb more';
        t.tabIndex = 0;
        t.setAttribute('role','button');
        t.setAttribute('aria-label', L(`Carica altre miniature (restanti ${remaining})`, `Load more thumbnails (${remaining} remaining)`));
        t.innerHTML = `<div class="moretxt"><b>+${remaining}</b><small>${L('Carica altre', 'Load more')}</small></div>`;

        const doLoad = ()=>{
          t.remove();
          loadNextBatch();
        };
        t.addEventListener('click', doLoad);
        t.addEventListener('keydown', (e)=>{
          if(e.key==='Enter' || e.key===' '){ e.preventDefault(); doLoad(); }
        });

        return t;
      }

      function refreshMoreTile(){
        const existing = container.querySelector('.thumb.more');
        if(existing) existing.remove();
        const more = createMoreTile();
        if(more) container.appendChild(more);
      }

      function loadNextBatch(){
        const end = Math.min(total, loaded + batchSize);

        // Micro-chunk per frame: non blocca il thread UI
        const chunk = 2;
        function step(){
          const until = Math.min(end, loaded + chunk);
          for(let i = loaded; i < until; i++){
            createThumb(i);
          }
          loaded = until;

          if(loaded < end){
            requestAnimationFrame(step);
          } else {
            refreshMoreTile();
          }
        }
        requestAnimationFrame(step);
      }

      loadNextBatch();
    }

    function renderLists(){
      listP1.innerHTML = '';
      listP2.innerHTML = '';

      const p1 = TIMELINE.filter(b=>b.part==='P1');
      const p2 = TIMELINE.filter(b=>b.part==='P2');

      for(const b of p1) listP1.appendChild(makeBlockCard(b));
      for(const b of p2) listP2.appendChild(makeBlockCard(b));

      p1TotalEl.textContent = String(p1.length);
      p2TotalEl.textContent = String(p2.length);
    }

    function renderWall(){
      wallGrid.innerHTML = '';
      for(const b of TIMELINE){
        const t = document.createElement('div');
        t.className = 'tile' + (isBlockDone(b.id) ? ' done' : '');
        t.title = `${b.key} - ${b.title}`;
        t.innerHTML = `${escapeHtml(b.key)}<br/><small>${escapeHtml(b.pages)}</small>`;
        t.addEventListener('click', ()=>{
          // open/expand block and scroll to it
          const det = document.querySelector(`details.block[data-block-id="${b.id}"]`);
          if(det){
            det.open = true;
            det.scrollIntoView({behavior:'smooth', block:'center'});
            setTimeout(()=> openViewer(b.id, 0), 240);
          }else{
            openViewer(b.id, 0);
          }
        });
        wallGrid.appendChild(t);
      }
    }

    function renderStats(){
      statTotal.textContent = String(TOTAL_BLOCKS);

      const done = completedCount();
      statDone.textContent = String(done);

      const pct = TOTAL_BLOCKS ? Math.round((done/TOTAL_BLOCKS)*100) : 0;
      statPct.textContent = pct + '%';
      progressFill.style.width = pct + '%';

      p1DoneEl.textContent = String(p1Done());
      p2DoneEl.textContent = String(p2Done());

      const unlocked = unlockedTracksCount();
      statTracks.textContent = `${unlocked}/7`;

      const bossReady = canEnterBoss();
      statBoss.textContent = bossReady ? '⚔️' : '🔒';
      bossDot.className = 'dot ' + (bossReady ? 'ok' : '');

      // Jukebox button visibility
      if(state.jukeboxUnlocked){
        btnJukebox.style.display = '';
        const anyNew = TRACKS.some(t => trackUnlocked(t) && state.lastPlayed !== t.id);
        jukeboxDot.className = 'dot ' + (anyNew ? 'ok' : '');
      }else{
        btnJukebox.style.display = 'none';
      }

      refreshCoins();
    }

    function renderGlossary(){
      const q = (glossSearch.value || '').trim().toLowerCase();
      glossList.innerHTML = '';

      const items = GLOSSARY.filter(g => !q || g.term.toLowerCase().includes(q) || g.desc.toLowerCase().includes(q));

      for(const g of items){
        const li = document.createElement('div');
        li.className = 'li';
        const blocks = (g.see||[]).map(id => TIMELINE.find(b=>b.id===id)).filter(Boolean);
        li.innerHTML = `
          <strong>${escapeHtml(g.term)}</strong>
          <p>${escapeHtml(g.desc)}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
            ${blocks.map(b=>`<button class="btn" data-open="${b.id}"><span class="dot"></span><span>${escapeHtml(b.key)} · ${escapeHtml(b.title)}</span></button>`).join('')}
          </div>
        `;
        li.addEventListener('click', (e)=>{
          const btn = e.target.closest('button[data-open]');
          if(!btn) return;
          const id = btn.getAttribute('data-open');
          closeModal(glossModal);
          const det = document.querySelector(`details.block[data-block-id="${id}"]`);
          if(det){
            det.open = true;
            det.scrollIntoView({behavior:'smooth', block:'start'});
            setTimeout(()=> openViewer(id, 0), 250);
          }else{
            openViewer(id, 0);
          }
        });
        glossList.appendChild(li);
      }
    }

    function renderAchievements(){
      achList.innerHTML = '';
      for(const a of ACH){
        const got = !!state.achievements[a.id];
        const li = document.createElement('div');
        li.className = 'li';
        const reward = a.reward();
        li.innerHTML = `
          <strong>${got ? '✅' : '⬜'} ${escapeHtml(a.title)}</strong>
          <p>${escapeHtml(a.desc)}</p>
          <p class="muted">${L('Ricompensa', 'Reward')}: +${reward.silver} Silver · +${reward.gold} Gold</p>
        `;
        achList.appendChild(li);
      }
    }

    function renderJukebox(){
      trackList.innerHTML = '';
      const done = completedCount();

      const baseUnlocked = TRACKS.filter(t=>!t.requiresEgg && !t.requiresBoss && !t.requiresBossAccess && !t.hidden).every(t=>trackUnlocked(t));
      eggPanel.style.display = baseUnlocked && !state.eggFound ? '' : 'none';

      for(const t of TRACKS.filter(t=>!t.hidden)){
        const unlocked = trackUnlocked(t);
        const row = document.createElement('div');
        row.className = 'track';
        const req = t.requiresBoss ? 'bossfight' : (t.requiresEgg ? 'easter egg' : `≥ ${t.unlockBlocks} ${L('blocchi', 'blocks')}`);
        row.innerHTML = `
          <div class="left">
            <strong>${escapeHtml(t.label)}</strong>
            <div class="tmeta">${L('Sblocco', 'Unlock requirement')}: ${escapeHtml(req)}</div>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <span class="lock ${unlocked?'on':''}"><span class="ic"></span><span>${unlocked ? L('sbloccata', 'unlocked') : L('bloccata', 'locked')}</span></span>
            <button class="btn" ${unlocked?'':'disabled'} data-play="${t.id}"><span class="dot"></span><span>Play</span></button>
          </div>
        `;
        row.querySelector('button[data-play]')?.addEventListener('click', ()=>{
          playTrack(t.id);
          state.lastPlayed = t.id;
          saveState();
          renderStats();
        });
        trackList.appendChild(row);
      }

      nowPlaying.textContent = audio && !audio.paused && audio.dataset.track ? audio.dataset.track : '-';
    }

    function renderAll(){
      renderStats();
      renderWall();
      renderGlossary();
      renderAchievements();
      renderJukebox();
    }

    // =========================
    // Viewer
    // =========================

    function openViewer(blockId, idx){
      const block = TIMELINE.find(b=>b.id===blockId);
      if(!block) return;
      currentBlock = block;
      currentIndex = clamp(idx, 0, block.files.length-1);

      vTitle.textContent = `${block.key} · ${block.title}`;
      vPath.textContent = block.path;
      vTot.textContent = String(block.files.length);

      // Build side list (mini, but in viewer)
      vThumbList.innerHTML = '';
      for(let i=0;i<block.files.length;i++){
        const f = block.files[i];
        const li = document.createElement('div');
        li.className = 'li';
        li.style.cursor = 'pointer';
        li.innerHTML = `<strong>${humanLabel(f)}</strong><p>${i+1}/${block.files.length}</p>`;
        li.addEventListener('click', ()=> setViewerIndex(i));
        vThumbList.appendChild(li);
      }

      vReward.textContent = L(
        `Completa il blocco per ottenere +${blockReward(block).silver} Silver (più eventuale drop Gold).`,
        `Complete the block to earn +${blockReward(block).silver} Silver, with a possible Gold drop.`
      );
      vHint.textContent = isBlockDone(block.id)
        ? L('Blocco già completato. Puoi comunque rivedere le pagine.', 'This block is already completed; you can still review its pages.')
        : L('Completa arrivando all’ultima pagina o premendo ✓.', 'Reach the final page or press ✓ to complete the block.');

      openModal(viewerModal);
      setViewerIndex(currentIndex);
    }

    function setViewerIndex(i){
      if(!currentBlock) return;
      const n = currentBlock.files.length;
      currentIndex = clamp(i, 0, n-1);
      const file = currentBlock.files[currentIndex];
      vImg.src = `img/${file}`;
      vCap.textContent = `${humanLabel(file)}  •  ${currentIndex+1}/${n}`;
      vIdx.textContent = String(currentIndex+1);

      // save max seen
      const prevMax = state.maxSeen[currentBlock.id] ?? -1;
      if(currentIndex > prevMax){
        state.maxSeen[currentBlock.id] = currentIndex;
        saveState();
      }

      // auto complete when last page reached
      if(currentIndex === n-1 && !isBlockDone(currentBlock.id)){
        markBlockDone(currentBlock.id, vMark);
      }

      // highlight selected in side list
      $$('#vThumbList .li').forEach((el, idx)=>{
        el.style.borderColor = idx===currentIndex ? 'rgba(125,211,252,.34)' : 'rgba(255,255,255,.10)';
        el.style.background = idx===currentIndex ? 'rgba(125,211,252,.10)' : 'rgba(0,0,0,.16)';
      });

      // keep selected visible
      const sel = $$('#vThumbList .li')[currentIndex];
      if(sel){
        sel.scrollIntoView({ block:'nearest' });
      }
    }

    // =========================
    // Completing blocks
    // =========================

    function markBlockDone(blockId, sourceEl){
      const already = isBlockDone(blockId);
      if(already){
        toastShow('OK', L('Blocco già segnato come completato.', 'The block is already marked as completed.'));
        return;
      }
      state.completed[blockId] = true;
      state.steps++;
      saveState();

      const block = TIMELINE.find(b=>b.id===blockId);
      const reward = block ? blockReward(block) : {silver: 10, gold:0};
      earnSilver(reward.silver, L(`${block ? block.key : 'Blocco'} completato`, `${block ? block.key : 'Block'} completed`));

      // unlock features
      unlockJukeboxIfNeeded();

      // milestone gold (guarantee 15 total on full completion)
      // - P1 complete
      if(block?.part === 'P1' && p1Done() === p1Total()){
        earnGold(5, L('Milestone: P1 completato', 'Milestone: P1 completed'));
      }
      // - P2 complete
      if(block?.part === 'P2' && p2Done() === p2Total()){
        earnGold(5, L('Milestone: P2 completato', 'Milestone: P2 completed'));
      }
      // - full clear
      if(completedCount() === TOTAL_BLOCKS){
        earnGold(5, 'Milestone: Full clear');
      }

      checkAchievements();

      renderStats();
      renderWall();

      // update card UI quick
      const det = document.querySelector(`details.block[data-block-id="${blockId}"]`);
      if(det){
        const pill = det.querySelector('.pill');
        pill?.classList.add('done');
        const chk = pill?.querySelector('.chk');
        if(chk) chk.style.background = 'var(--ok)';
        const todo = det.querySelector('.bmeta .chip:last-child b');
        if(todo) todo.textContent = 'DONE';
        const lastChip = det.querySelector('.bmeta .chip:last-child');
        if(lastChip){
          lastChip.style.borderColor = 'rgba(57,217,138,.45)';
          lastChip.style.background = 'rgba(57,217,138,.10)';
        }
      }

      // prompt for boss readiness
      if(canEnterBoss() && !state.bossUnlockedOnce){
        toastShow(L('Bossfight pronta', 'Bossfight ready'), L('Hai completato il programma. Se hai 15 Gold, puoi entrare nella simulazione orale.', 'You completed the course. With 15 Gold, you can enter the oral-exam simulation.'));
      }

      renderJukebox();
    }

    // =========================
    // Bossfight
function renderBossIntro(){
  // Popola la griglia “showoff” con i blocchi completati.
  // La sezione e' gia' nel DOM (index.html); qui aggiorniamo solo il contenuto.
  const wall = $('#bossChipWall');
  if(!wall) return;

  wall.innerHTML = '';

  // Mostriamo tutti i blocchi della timeline (P1+P2) compattati.
  // Anche se l'utente puo' richiamare la bossfight piu' volte, ricostruiamo sempre.
  for(let i=0;i<TIMELINE.length;i++){
    const b = TIMELINE[i];
    const chip = document.createElement('div');
    chip.className = 'mini';
    if(state.completed && state.completed[b.id]) chip.classList.add('done');
    chip.textContent = b.key || b.id;
    chip.style.animationDelay = (i * 0.03).toFixed(2) + 's';
    wall.appendChild(chip);
  }
}

    // =========================

    
    // Boss modal helpers
    function ensureBossState(){
      if(!state.boss || typeof state.boss !== 'object') state.boss = { done: {} };
      if(!state.boss.done || typeof state.boss.done !== 'object') state.boss.done = {};
    }

    const BOSS_PART_TITLES = {
      1: L('Parte 1 (Obbligatori)', 'Part 1 (Required)'),
      2: L('Parte 2 (Obbligatori)', 'Part 2 (Required)'),
      3: L('Parte 3 (Extra-Impegnative e Rare)', 'Part 3 (Extra - Challenging and Rare)'),
    };

    function bossRequiredDims(){
      // Di default: Parte 1 + Parte 2 sono obbligatorie; Parte 3 è extra.
      return BOSS_DIMS.filter(d => d.part !== 3);
    }

    function bossRequiredDoneCount(){
      ensureBossState();
      const req = bossRequiredDims();
      return req.reduce((acc, d) => acc + (state.boss.done[d.id] ? 1 : 0), 0);
    }

    function bossUpdateHP(){
      if(!bossHPFill || !bossHPText) return;
      ensureBossState();
      const req = bossRequiredDims();
      const done = bossRequiredDoneCount();
      const total = req.length || 1;
      const pct = Math.round((done / total) * 100);
      bossHPFill.style.width = pct + '%';
      const remaining = Math.max(0, req.length - done);
      bossHPText.textContent = L(`Obbligatori: ${done}/${req.length} · Mancano: ${remaining}`, `Required: ${done}/${req.length} · Remaining: ${remaining}`);
      const allDone = BOSS_DIMS.every(d => !!state.boss.done[d.id]);
      if(bossHintText){
        if(allDone){
          bossHintText.textContent = L('🏁 Tutte le DIM completate. Ricompensa sbloccata.', '🏁 Every DIM is completed. Reward unlocked.');
        } else if(remaining === 0){
          bossHintText.textContent = L('✅ Obbligatori completati. Completa anche gli extra per sbloccare la traccia VI.', '✅ Required DIMs completed. Complete the extra DIMs to unlock track VI.');
        } else {
          bossHintText.textContent = L('Completa gli obbligatori per “battere” la bossfight.', 'Complete the required DIMs to defeat the bossfight.');
        }
      }

      // Ricompensa finale: quando spunti TUTTE le DIM (incluse le Extra), sblocchi la traccia VI.
      if(allDone && !state.bossRewardUnlocked){
        unlockTrack('t6');
        playTrack('t6');
      }
    }

    function bossRenderList(){
      if(!bossList) return;
      ensureBossState();

      bossList.innerHTML = '';
      const parts = [1,2,3];
      for(const p of parts){
        const wrap = document.createElement('div');
        wrap.className = 'boss-part';
        const h = document.createElement('h4');
        h.textContent = BOSS_PART_TITLES[p] || (L('Parte ', 'Part ') + p);
        wrap.appendChild(h);

        const dims = BOSS_DIMS.filter(d => d.part === p);
        for(const d of dims){
          const item = document.createElement('div');
          item.className = 'dim-item';
          if(d.required) item.dataset.required = '1';
          item.dataset.dim = String(d.id);

          const left = document.createElement('div');
          left.className = 'dim-left';

          const checkWrap = document.createElement('label');
          checkWrap.className = 'dim-check';
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.checked = !!state.boss.done[d.id];
          cb.addEventListener('change', () => {
            ensureBossState();
            state.boss.done[d.id] = cb.checked;
            saveState();
            bossUpdateHP();
            if(cb.checked){
              toastShow('Bossfight', L(`Segnata: DIM ${d.id}`, `Marked: DIM ${d.id}`));
            }
          });
          checkWrap.appendChild(cb);

          const txt = document.createElement('div');
          txt.className = 'dim-text';
          // NOTE: user asked “solo testo”; l’HTML qui serve solo per corsivo/simboli.
          txt.innerHTML = d.html;

          left.appendChild(checkWrap);
          left.appendChild(txt);

          const actions = document.createElement('div');
          actions.className = 'dim-actions';

          const practice = document.createElement('button');
          practice.className = 'btn sm';
          practice.textContent = L('Allenati', 'Practise');
          practice.addEventListener('click', () => openChallenge(d.id));
          actions.appendChild(practice);

          // Soluzioni (opzionale): immagini che aggiungerai tu.
          // Convenzione consigliata: boss/solbf{ID}_1.jpg, boss/solbf{ID}_2.jpg, ...
          const det = document.createElement('details');
          det.className = 'spoiler';
          const sum = document.createElement('summary');
          sum.textContent = L('Soluzioni (opzionale)', 'Solutions (optional)');
          det.appendChild(sum);

          const body = document.createElement('div');
          body.className = 'spoiler-body';
          const base = `boss/solbf${d.id}`;

          // Soluzioni - thumbnails leggere (come block-body): batch + lazy reale
          const hint = document.createElement('div');
          hint.className = 'muted small';
          hint.innerHTML = L(
            'Immagini della soluzione, se presenti: un clic le apre a grandezza intera.',
            'Solution images, where available: click one to open it full size.'
          );
          body.appendChild(hint);

          const grid = document.createElement('div');
          grid.className = 'sol-grid';

          const TINY = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
          const maxImgs = 6;
          const batch = 2;

          if(!window.__thumbIO){
            window.__thumbIO = new IntersectionObserver((entries, obs)=>{
              for(const e of entries){
                if(!e.isIntersecting) continue;
                const img = e.target;
                const src = img.dataset.src;
                if(src){
                  img.src = src;
                  img.removeAttribute('data-src');
                }
                obs.unobserve(img);
              }
            }, { root: null, rootMargin: '160px', threshold: 0.01 });
          }
          const io = window.__thumbIO;

          let shown = 0;

          function makeSolThumb(k){
            const wrap = document.createElement('div');
            wrap.className = 'sol-thumb';
            wrap.tabIndex = 0;

            const img = document.createElement('img');
            img.className = 'sol-img';
            img.loading = 'lazy';
            img.decoding = 'async';
            img.alt = L(`Soluzione DIM ${d.id} (${k})`, `DIM ${d.id} solution (${k})`);
            img.src = TINY;
            img.dataset.src = `${base}_${k}.jpg`;
            img.setAttribute('fetchpriority','low');
            io.observe(img);

            img.onerror = () => { wrap.remove(); refreshMore(); };

            const badge = document.createElement('div');
            badge.className = 'sol-badge';
            badge.textContent = String(k);

            wrap.appendChild(img);
            wrap.appendChild(badge);

            const openFull = ()=>{
              const src = img.dataset.src || img.src;
              if(src && src !== TINY) window.open(src, '_blank', 'noopener');
            };
            wrap.addEventListener('click', openFull);
            wrap.addEventListener('keydown', (e)=>{
              if(e.key==='Enter' || e.key===' '){ e.preventDefault(); openFull(); }
            });

            grid.appendChild(wrap);
          }

          function makeMoreTile(remaining){
            const t = document.createElement('div');
            t.className = 'sol-more';
            t.tabIndex = 0;
            t.setAttribute('role','button');
            t.innerHTML = `<div class="moretxt"><b>+${remaining}</b><small>${L('Carica altre', 'Load more')}</small></div>`;

            const doLoad = ()=>{
              t.remove();
              loadNext();
            };
            t.addEventListener('click', doLoad);
            t.addEventListener('keydown', (e)=>{
              if(e.key==='Enter' || e.key===' '){ e.preventDefault(); doLoad(); }
            });
            grid.appendChild(t);
          }

          function refreshMore(){
            const oldMore = grid.querySelector('.sol-more');
            if(oldMore) oldMore.remove();
            const remaining = maxImgs - shown;
            if(remaining > 0){
              makeMoreTile(remaining);
            }
          }

          function loadNext(){
            const target = Math.min(maxImgs, shown + batch);
            const chunk = 1;
            function step(){
              const until = Math.min(target, shown + chunk);
              for(let k = shown + 1; k <= until; k++){
                makeSolThumb(k);
              }
              shown = until;
              if(shown < target){
                requestAnimationFrame(step);
              } else {
                refreshMore();
              }
            }
            requestAnimationFrame(step);
          }

          body.appendChild(grid);
          if([0,1,2,3,4,5,7,18].includes(+d.id)){ // only these have pictures; the others open the written proof
            loadNext();det.appendChild(body);
            actions.appendChild(det);
          } else {
            const read = document.createElement('a');
            read.className = 'btn sm';
            read.href = `boss/soluzioni_3d.html?dim=${d.id}&lang=${window.CP_LANGUAGE === 'en' ? 'en' : 'it'}`;
            read.textContent = window.CP_LANGUAGE === 'en' ? 'Solution' : 'Soluzione';
            actions.appendChild(read);
          }

          item.appendChild(left);
          item.appendChild(actions);
          wrap.appendChild(item);
        }

        bossList.appendChild(wrap);
      }

      bossUpdateHP();
      // Render LaTeX (MathJax) if available
      typesetMath(bossList);
    }

    // Random challenge (timer + self-check)
    let challengeActiveId = null;
    let challengeRemaining = 90;
    let challengeInterval = null;

    function fmtTime(s){
      const mm = String(Math.floor(s/60)).padStart(2,'0');
      const ss = String(s%60).padStart(2,'0');
      return `${mm}:${ss}`;
    }

    function challengeSetTime(seconds){
      challengeRemaining = Math.max(0, seconds|0);
      if(challengeTimer) challengeTimer.textContent = fmtTime(challengeRemaining);
    }

    function challengeStop(){
      if(challengeInterval){ clearInterval(challengeInterval); challengeInterval = null; }
      if(challengeStartBtn) challengeStartBtn.textContent = L('Avvia timer', 'Start timer');
    }

    function challengeStart(){
      if(challengeInterval) return;
      if(challengeRemaining <= 0) challengeSetTime(90);
      if(challengeStartBtn) challengeStartBtn.textContent = L('Pausa', 'Pause');
      challengeInterval = setInterval(() => {
        challengeRemaining -= 1;
        if(challengeTimer) challengeTimer.textContent = fmtTime(challengeRemaining);
        if(challengeRemaining <= 0){
          challengeStop();
          toastShow('Timer', L('Tempo! Se hai finito, premi “Ho risposto”.', 'Time is up. If you finished, select “I have answered”.'));
        }
      }, 1000);
    }

    function challengeToggle(){
      if(challengeInterval){
        challengeStop();
      }else{
        challengeStart();
      }
    }

    function openChallenge(dimId){
      const d = BOSS_DIMS.find(x => x.id === dimId);
      if(!d) return;
      challengeActiveId = dimId;
      if(challengeTitle) challengeTitle.textContent = L(`Sfida · DIM ${d.id}`, `Challenge · DIM ${d.id}`);
      if(challengeText) challengeText.innerHTML = d.html;
      if(challengeText) typesetMath(challengeText);
      challengeSetTime(90);
      challengeStop();
      if(bossChallenge) bossChallenge.hidden = false;
      // scroll into view inside modal
      try{ bossModal.querySelector('.modal-card').scrollTo({ top: 0, behavior: 'smooth' }); }catch(e){}
    }

    function pickRandomDim(){
      const req = bossRequiredDims();
      const remaining = req.filter(d => !state.boss?.done?.[d.id]);
      const pool = remaining.length ? remaining : req;
      return pool[Math.floor(Math.random()*pool.length)];
    }

    function openRandomChallenge(){
      ensureBossState();
      const d = pickRandomDim();
      if(!d){ toastShow('Bossfight', L('Nessuna DIM disponibile.', 'No DIM is available.')); return; }
      openChallenge(d.id);
      // auto-start timer
      challengeStart();
    }

    function markChallengeDone(){
      if(challengeActiveId === null) return;
      ensureBossState();
      challengeStop();
      state.boss.done[challengeActiveId] = true;
      saveState();
      bossRenderList(); // refresh checks & HP
      toastShow('Bossfight', L(`✅ Completata: DIM ${challengeActiveId}`, `✅ Completed: DIM ${challengeActiveId}`));
    }

    function bossOpenModal(){
      bossRenderList();
      lockPageScroll();
      openModal(bossModal);
      ensureBossMusicBtn();
      updateBossMusicBtn();
      // ensure top inside modal
      try{ bossModal.querySelector('.modal-card').scrollTop = 0; }catch(e){}
    }

    function bossCloseModal(){
      closeModal(bossModal);
      unlockPageScroll();
      // stop timer
      challengeStop();
      if(bossChallenge) bossChallenge.hidden = true;

      // revert theme (and stop boss music if it's currently playing)
      document.body.classList.remove('ice-mode');
      stopBossMusic();
    }


    function startBossfight(){
      const allDone = completedCount() === TOTAL_BLOCKS;
      if(!allDone){
        toastShow('Bossfight', L('Prima completa tutti i blocchi (P1 + P2).', 'Complete every P1 and P2 block first.'));
        return;
      }

      // Ticket: 15 monete d'oro (una sola volta)
      if(!state.bossUnlockedOnce){
        if(state.coins.gold < 15){
          toastShow('Bossfight', L('Servono 15 monete d’oro (le ottieni completando il programma).', 'You need 15 Gold coins, which are earned by completing the course.'));
          return;
        }
        state.coins.gold -= 15;
        state.bossUnlockedOnce = true;
        saveState();
        updateCoins();
      }

      // Entrata arena: avviamo la musica della Bossfight (auto).
      // Nota: viene chiamata dentro il click, cosi autoplay e' molto piu probabile.
      playBossMusic();


      // Ice theme
      document.body.classList.add('ice-mode');

      // Showoff rapido (chip wall) + poi apri bossfight
      bossIntro.classList.add('show');
      renderBossIntro();
      setTimeout(()=>{
        bossIntro.classList.remove('show');
        bossOpenModal();
      }, 950);
    }


    // =========================
    // Audio
    // =========================

    function playTrack(id, opts={}){
      const track = TRACKS.find(t=>t.id===id);
      // se stavi usando la musica boss, passando a una traccia jukebox la disattiviamo
      try{ audio.dataset.bossMusic = '0'; }catch(e){}
      if(!track) return;

      const unlocked = trackUnlocked(track) || opts.force;
      if(!unlocked){
        toastShow('Jukebox', L('Traccia ancora bloccata.', 'This track is still locked.'));
        return;
      }

      try{
        audio.pause();
        audio.currentTime = 0;
      }catch(e){}

      audio.src = track.file;
      audio.dataset.track = track.label;
      audio.dataset.trackId = track.id;
      const playPromise = audio.play();
      if(playPromise && typeof playPromise.then==='function'){
        playPromise.then(()=>{
          if(opts.showToast!==false) toastShow('🎧 Now playing', track.label);
          nowPlaying.textContent = track.label;
        }).catch(()=>{
          // Autoplay blocked or missing file
          if(opts.showToast!==false) toastShow('Audio', L('Impossibile avviare (autoplay bloccato o file mancante).', 'Playback failed because autoplay is blocked or the file is missing.'));
        });
      }else{
        if(opts.showToast!==false) toastShow('🎧 Now playing', track.label);
      }
    }

    
    // =========================
    // Bossfight music controls
    // =========================

    function updateBossMusicBtn(){
      if(!bossMusicBtn) return;
      const on = audio && audio.dataset.bossMusic === '1' && !audio.paused;
      bossMusicBtn.innerHTML = on
        ? `<span class="dot ok"></span><span>${L('Musica', 'Music')}: ON</span>`
        : `<span class="dot"></span><span>${L('Musica', 'Music')}: OFF</span>`;
    }

    function ensureBossMusicBtn(){
      if(bossMusicBtn) return;
      if(!bossClose) return;
      const host = bossClose.parentElement || (bossModal ? bossModal.querySelector('.modal-head') : null) || (bossModal ? bossModal.querySelector('.modal-card') : null) || bossModal;
      if(!host) return;

      const btn = document.createElement('button');
      btn.id = 'bossMusicBtn';
      btn.className = 'btn sm';
      btn.title = L('Avvia/Ferma la musica della Bossfight', 'Start or stop the Bossfight music');
      btn.style.marginRight = '8px';
      btn.addEventListener('click', ()=>{
        if(audio && audio.dataset.bossMusic === '1' && !audio.paused) stopBossMusic();
        else playBossMusic();
      });

      host.insertBefore(btn, bossClose);
      bossMusicBtn = btn;
      updateBossMusicBtn();
    }

    function playBossMusic(){
      if(!audio) return;
      ensureBossMusicBtn();

      audio.dataset.bossMusic = '1';
      audio.dataset.trackId = 'boss';
      audio.dataset.track = BOSS_MUSIC_LABEL;

      try{ audio.pause(); audio.currentTime = 0; }catch(e){}
      audio.src = BOSS_MUSIC_FILE;

      const p = audio.play();
      if(p && typeof p.then === 'function'){
        p.then(()=>{
          nowPlaying.textContent = BOSS_MUSIC_LABEL;
          updateBossMusicBtn();
        }).catch(()=>{
          updateBossMusicBtn();
          toastShow('Audio', L('Autoplay bloccato: premi "Musica" nella Bossfight per avviare.', 'Autoplay is blocked; select “Music” in the Bossfight to start playback.'));
        });
      }else{
        nowPlaying.textContent = BOSS_MUSIC_LABEL;
        updateBossMusicBtn();
      }
    }

    function stopBossMusic(){
      if(!audio) return;
      if(audio.dataset.bossMusic === '1'){
        try{ audio.pause(); }catch(e){}
        try{ audio.currentTime = 0; }catch(e){}
        audio.dataset.bossMusic = '0';
        if(audio.dataset.trackId === 'boss') audio.dataset.trackId = '';
        if(audio.dataset.track === BOSS_MUSIC_LABEL) audio.dataset.track = '';
        nowPlaying.textContent = '-';
      }
      updateBossMusicBtn();
    }

function stopAudio(){
      try{ audio.pause(); }catch(e){}
      try{ audio.currentTime = 0; }catch(e){}
      // Se era musica boss, spegniamo il flag (cosi non interferisce con altre tracce)
      try{ audio.dataset.bossMusic = '0'; }catch(e){}
      nowPlaying.textContent = '-';
    }

    // aggiorna pulsante musica boss quando finisce
    try{ audio.addEventListener('ended', ()=>{ updateBossMusicBtn(); }); }catch(e){}

    // =========================
    // Easter egg
    // =========================

    const KONAMI = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
    let keyBuf = [];

    function enableEgg(reason=''){
      if(state.eggFound) return;
      state.eggFound = true;
      saveState();
      toastShow(L('Easter egg trovato', 'Easter egg found'), L(`Hai trovato l’easter egg! ${reason ? '· '+reason : ''}`, `You found the easter egg! ${reason ? '· '+reason : ''}`));
      checkAchievements();
      renderJukebox();
      renderStats();
    }

    // click 7 times in 2 seconds on silver coin
    let clickTimes = [];
    silverBtn.addEventListener('click', ()=>{
      const t = Date.now();
      clickTimes.push(t);
      clickTimes = clickTimes.filter(x => t - x < 2000);
      if(clickTimes.length >= 7){
        enableEgg('ψ×7');
        clickTimes = [];
      }
    });

    document.addEventListener('keydown', (e)=>{
      const k = e.key;
      if(k==='Escape' && bossModal && bossModal.classList.contains('show')){ bossCloseModal(); return; }
      keyBuf.push(k);
      keyBuf = keyBuf.slice(-KONAMI.length);
      const ok = keyBuf.every((x, i) => {
        const target = KONAMI[i];
        if(target.length === 1) return String(x).toLowerCase() === target;
        return x === target;
      });
      if(ok){
        enableEgg('Konami');
        keyBuf = [];
      }

      // Viewer shortcuts
      if(viewerModal.classList.contains('show')){
        if(k === 'Escape'){ closeModal(viewerModal); }
        if(k === 'ArrowLeft'){ setViewerIndex(currentIndex-1); }
        if(k === 'ArrowRight'){ setViewerIndex(currentIndex+1); }
      }
      if(zoomModal.classList.contains('show') && k === 'Escape') closeModal(zoomModal);
      if(glossModal.classList.contains('show') && k === 'Escape') closeModal(glossModal);
      if(achModal.classList.contains('show') && k === 'Escape') closeModal(achModal);
      if(walletModal.classList.contains('show') && k === 'Escape') closeModal(walletModal);
      if(jukeboxModal.classList.contains('show') && k === 'Escape') closeModal(jukeboxModal);
    });

    // =========================
    // Events
    // =========================

    function escapeHtml(s){
      return String(s).replace(/[&<>\"']/g, (c)=>({
        '&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;','\'':'&#39;'
      }[c] || c));
    }

    btnExpandAll.addEventListener('click', ()=>{
      $$('details.block').forEach(d=> d.open = true);
      toastShow(L('Indice', 'Index'), L('Tutti i blocchi espansi.', 'All blocks expanded.'));
    });
    btnCollapseAll.addEventListener('click', ()=>{
      $$('details.block').forEach(d=> d.open = false);
      toastShow(L('Indice', 'Index'), L('Tutti i blocchi chiusi.', 'All blocks collapsed.'));
    });

    btnReset.addEventListener('click', ()=>{
      const ok = confirm(L('Reset totale progressi? (solo sul browser: localStorage)', 'Reset all progress stored in this browser?'));
      if(!ok) return;
      localStorage.removeItem(STORAGE_KEY);
      if(typeof STORAGE_KEY_FALLBACK !== 'undefined') localStorage.removeItem(STORAGE_KEY_FALLBACK);
      state = loadState();
      toastShow('Reset', L('Progressi resettati.', 'Progress reset.'));
      location.reload();
    });

    function confirmLeaveIndex(){
      const ok = confirm(L('Vuoi tornare all’indice principale?', 'Return to the main index?'));
      if(ok){
        window.location.href = '../../../../index.html';
      }
    }

    btnMainIndex.addEventListener('click', confirmLeaveIndex);

    brandHome.addEventListener('click', ()=>{
      window.scrollTo({ top:0, behavior:'smooth' });
    });

    btnToTop.addEventListener('click', ()=> window.scrollTo({ top:0, behavior:'smooth' }));

    window.addEventListener('scroll', ()=>{
      const y = window.scrollY || document.documentElement.scrollTop;
      btnToTop.style.display = y > 600 ? '' : 'none';
    }, { passive:true });

    // Viewer controls
    vPrev.addEventListener('click', ()=> setViewerIndex(currentIndex-1));
    vNext.addEventListener('click', ()=> setViewerIndex(currentIndex+1));
    vClose.addEventListener('click', ()=> closeModal(viewerModal));

    vZoom.addEventListener('click', ()=>{
      zImg.src = vImg.src;
      openModal(zoomModal);
    });
    zClose.addEventListener('click', ()=> closeModal(zoomModal));

    vMark.addEventListener('click', ()=>{
      if(!currentBlock) return;
      markBlockDone(currentBlock.id, vMark);
    });

    // Glossary
    btnGlossario.addEventListener('click', ()=>{ renderGlossary(); openModal(glossModal); glossSearch.focus(); });
    glossClose.addEventListener('click', ()=> closeModal(glossModal));
    glossSearch.addEventListener('input', renderGlossary);

    // Achievements
    btnAchievements.addEventListener('click', ()=>{ renderAchievements(); openModal(achModal); });
    achClose.addEventListener('click', ()=> closeModal(achModal));

    // Wallet
    btnWallet.addEventListener('click', ()=>{ refreshCoins(); openModal(walletModal); });
    walletClose.addEventListener('click', ()=> closeModal(walletModal));
    btnConvert.addEventListener('click', convertSilverToGold);

    // Jukebox
    btnJukebox.addEventListener('click', ()=>{ renderJukebox(); openModal(jukeboxModal); });
    jbClose.addEventListener('click', ()=> closeModal(jukeboxModal));
    jbStop.addEventListener('click', stopAudio);

    btnKonami.addEventListener('click', ()=>{
      toastShow('Hint', L('↑↑↓↓←→←→BA  (oppure ψ×7 sulla moneta Silver)', '↑↑↓↓←→←→BA  (or ψ×7 on the Silver coin)'));
    });

    // Boss
    btnBoss.addEventListener('click', startBossfight);

    // Boss modal events
    if(bossModal){
      bossModal.addEventListener('click', (e)=>{ if(e.target === bossModal) bossCloseModal(); });
    }
    if(bossClose) bossClose.addEventListener('click', bossCloseModal);
    if(bossBackHome) bossBackHome.addEventListener('click', () => {
      const ok = confirm(L('Vuoi tornare al menu principale?', 'Return to the main menu?'));
      if(ok) bossCloseModal();
    });
    if(bossScrollTop) bossScrollTop.addEventListener('click', () => {
      try{ bossModal.querySelector('.modal-card').scrollTo({ top:0, behavior:'smooth' }); }catch(e){}
    });
    if(bossRandomBtn) bossRandomBtn.addEventListener('click', openRandomChallenge);
    if(bossResetBtn) bossResetBtn.addEventListener('click', () => {
      const ok = confirm(L('Reset bossfight: vuoi togliere tutti i check delle DIM? (Non tocca i blocchi P1/P2)', 'Reset the bossfight and clear every DIM check? P1 and P2 blocks are not affected.'));
      if(!ok) return;
      ensureBossState();
      state.boss.done = {};
      saveState();
      bossRenderList();
      toastShow('Bossfight', L('Reset completato.', 'Reset completed.'));
    });

    if(challengeClose) challengeClose.addEventListener('click', () => {
      challengeStop();
      if(bossChallenge) bossChallenge.hidden = true;
    });
    if(challengeStartBtn) challengeStartBtn.addEventListener('click', challengeToggle);
    if(challengeDoneBtn) challengeDoneBtn.addEventListener('click', () => {
      markChallengeDone();
    });


    // Toast
    toastClose.addEventListener('click', toastHide);
    toastEl.addEventListener('click', (e)=>{
      if(e.target === toastEl) toastHide();
    });

    // Coin clicks: little feedback
    goldBtn.addEventListener('click', ()=> spin(goldCoin,true));

    // =========================
    // Boot
    // =========================

    function boot(){
      renderLists();
      renderAll();

      // unlock jukebox if already eligible (coming back)
      unlockJukeboxIfNeeded();
      checkAchievements();
      renderStats();

      // viewer modal click outside to close
      viewerModal.addEventListener('click', (e)=>{ if(e.target === viewerModal) closeModal(viewerModal); });
      zoomModal.addEventListener('click', (e)=>{ if(e.target === zoomModal) closeModal(zoomModal); });
      glossModal.addEventListener('click', (e)=>{ if(e.target === glossModal) closeModal(glossModal); });
      achModal.addEventListener('click', (e)=>{ if(e.target === achModal) closeModal(achModal); });
      walletModal.addEventListener('click', (e)=>{ if(e.target === walletModal) closeModal(walletModal); });
      jukeboxModal.addEventListener('click', (e)=>{ if(e.target === jukeboxModal) closeModal(jukeboxModal); });
    }


    // --- Extra UI controls (SFX • Footer • Scroll Down) ---
    function syncSfxBtn(){
      if(!btnSfx || !sfxIcon) return;
      sfxIcon.textContent = state.sfxOn ? '🔊' : '🔇';
      btnSfx.setAttribute('aria-pressed', state.sfxOn ? 'true' : 'false');
    }
    syncSfxBtn();

    if(btnSfx){
      btnSfx.addEventListener('click', ()=>{
        state.sfxOn = !state.sfxOn;
        saveState();
        syncSfxBtn();
        toast(state.sfxOn ? 'SFX: ON' : 'SFX: OFF');
      });
    }

    if(btnMainIndexFooter){
      btnMainIndexFooter.addEventListener('click', ()=> confirmLeaveIndex());
    }
    if(btnBossFooter){
      btnBossFooter.addEventListener('click', ()=> startBossfight());
    }

    function completeAllForBoss(){
      for(const b of TIMELINE){ state.completed[b.id] = true; }
      state.coins.gold = Math.max(state.coins.gold || 0, 15);
      state.coins.silver = Math.max(state.coins.silver || 0, 200);
      saveState();
      renderAll();
      refreshCoins();
      unlockJukeboxIfNeeded();
      checkAchievements();
      renderStats();
    }

    if(btnCompleteAll){
      btnCompleteAll.addEventListener('click', ()=>{
        const ok = confirm(L(`Segnare TUTTO come completato e saltare alla Bossfight?

(Usalo per test o se vuoi andare diretto alla simulazione orale.)`, `Mark EVERYTHING as completed and jump to the Bossfight?

(Use this for testing or to go directly to the oral-exam simulation.)`));
        if(!ok) return;
        completeAllForBoss();
        toast(L('✔ Programma marcato come completato', '✔ Course marked as completed'));
        startBossfight();
      });
    }

    if(btnToBottom){
      btnToBottom.addEventListener('click', ()=>{
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
      });
    }

    // show/hide floating buttons
    window.addEventListener('scroll', ()=>{
      const y = window.scrollY || document.documentElement.scrollTop;
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      if(btnToTop) btnToTop.style.display = y>600 ? '' : 'none';
      if(btnToBottom) btnToBottom.style.display = (max - y) > 600 ? '' : 'none';
    }, {passive:true});

    boot();

  })();

// Sync altezza topbar -> CSS var (evita che qc-hud copra i bottoni su certi telefoni)
(function(){
  const topbar = document.querySelector('.topbar');
  if(!topbar) return;

  const setH = ()=>{
    const h = Math.ceil(topbar.getBoundingClientRect().height);
    document.documentElement.style.setProperty('--topbarH', h + 'px');
  };

  setH();
  window.addEventListener('resize', setH, { passive:true });

  if('ResizeObserver' in window){
    const ro = new ResizeObserver(setH);
    ro.observe(topbar);
  }
})();
