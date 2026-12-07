// HISTORY, the deep layer: for every stop, a longer story in several paragraphs, what it led to,
// and 2–5 sources you can click to read more. Written for Codel in our own words.
// Keys are era ids from history.js; runnable hits use 'hit:<id>'.
// Every link is checked by scripts/check-links.mjs (npm run check:links). Wikipedia is used as a
// secondary source next to museums, original papers and official pages.
const W = (page) => `https://en.wikipedia.org/wiki/${page}`;
const SEP = (entry) => `https://plato.stanford.edu/entries/${entry}/`;

export const DEEP = {
  abacus: {
    story: [
      'Counting is older than writing. People tallied with notches, knots and pebbles, and in Mesopotamia scribes worked sums on boards ruled into columns. Moving a pebble from one column to the next meant ten of the smaller unit, so the board itself did the bookkeeping of place value.',
      'Greek and Roman counting tables worked the same way, and the Romans also made small bronze hand abaci with beads in slots. In China the suanpan, with beads on rods, became the standard tool for merchants; Japan refined it into the soroban, with one bead above the bar and four below.',
      'An abacus does not calculate by itself. The person moves the beads, following memorised rules. That split between a device that holds the state and a set of rules that changes it is exactly the split between memory and program in a computer.',
    ],
    led: 'Holding numbers in a device was solved. The next step was a device that could do the carrying itself: gears.',
    src: [['Abacus (Wikipedia)', W('Abacus')], ['Suanpan (Wikipedia)', W('Suanpan')], ['Soroban (Wikipedia)', W('Soroban')]],
  },
  pascal: {
    story: [
      'Blaise Pascal\'s father was a royal tax official in Rouen who spent nights adding columns of money. In 1642, aged nineteen, Pascal began designing a machine to help. After many prototypes he presented it in 1645, and in 1649 he received a royal privilege that gave him the sole right to make calculating machines in France.',
      'Each digit sat on a wheel turned with a stylus. The clever part was the carry: as a wheel passed from 9 to 0, a weighted lever dropped and pushed the next wheel forward by one. Subtraction was done with a trick called nines\' complement, showing the answer in a second row of windows.',
      'The Pascaline was costly, and French money of the time was not decimal, which made some versions awkward. Still, it was the first calculator built in a small series and shown to the public, and it made the case that arithmetic could be mechanised.',
    ],
    led: 'Leibniz saw Pascal\'s idea and wanted a machine that could multiply too, and he went on to think about which number system a machine should use.',
    src: [['Pascal\'s calculator (Wikipedia)', W('Pascal%27s_calculator')], ['Blaise Pascal (Stanford Encyclopedia of Philosophy)', SEP('pascal')], ['Mechanical calculator (Wikipedia)', W('Mechanical_calculator')]],
  },
  leibniz: {
    story: [
      'Gottfried Wilhelm Leibniz, philosopher and co-inventor of calculus, showed a wooden model of his calculating machine to the Royal Society in London in 1673. His Stepped Reckoner used a cylinder with teeth of increasing length. Sliding a gear along it chose how many teeth it caught, so a single crank turn could add any digit, and repeated turns multiplied.',
      'The machine was never fully reliable in his lifetime, but the stepped drum was used in mechanical calculators, such as the arithmometer, into the 20th century.',
      'Leibniz also studied binary. In 1703 he published an explanation of arithmetic using only 0 and 1, showing how simple its tables for adding and multiplying are, and connected it to the patterns of the Chinese I Ching. He dreamed of a universal language of reasoning in which arguments could be settled by calculation.',
    ],
    led: 'Binary waited for the right switches. Meanwhile, the idea of controlling a machine with stored patterns arrived from an unexpected place: weaving.',
    src: [['Stepped reckoner (Wikipedia)', W('Stepped_reckoner')], ['Leibniz (Stanford Encyclopedia of Philosophy)', SEP('leibniz')], ['Leibniz\'s binary paper, 1703: Explication de l\'Arithmétique Binaire (Wikipedia)', W('Explication_de_l%27Arithm%C3%A9tique_Binaire')]],
  },
  loom: {
    story: [
      'Patterned silk was woven on draw looms, where a second worker, the drawboy, lifted groups of threads by hand for every row. It was slow work and easy to get wrong. Earlier inventors, including Basile Bouchon and Jean-Baptiste Falcon in the 1720s and Jacques de Vaucanson later, had tried paper tape and cards to choose which threads lift.',
      'Joseph Marie Jacquard combined and improved those ideas into a reliable attachment, shown around 1804. A chain of stiff punched cards passed over the loom: where a card had a hole, a hook passed through and lifted its thread; where it had none, the thread stayed down. One card was one row of the picture.',
      'With enough cards, a loom could weave detailed images, including a famous silk portrait of Jacquard himself that needed thousands of cards. Weavers in Lyon at first feared for their jobs, but the loom spread worldwide. The important idea was that the pattern was stored outside the machine and could be swapped.',
    ],
    led: 'Charles Babbage owned one of those woven portraits, and planned to use punched cards to feed instructions and numbers into his engines.',
    src: [['Jacquard machine (Wikipedia)', W('Jacquard_machine')], ['Joseph Marie Jacquard (Wikipedia)', W('Joseph_Marie_Jacquard')], ['Punched card (Wikipedia)', W('Punched_card')]],
  },
  engine: {
    story: [
      'In the early 1800s, navigators, engineers and bankers relied on printed tables of numbers. They were worked out by teams of human computers and then typeset by hand, and errors crept in at every step. Charles Babbage set out to build a machine that would compute the tables and print them directly.',
      'The trick he used is the method of finite differences. For a polynomial, the differences between neighbouring values eventually become constant, so every new value can be found just by adding. A machine of columns of number wheels, each adding into the next, could therefore produce a whole table using only addition.',
      'The government funded the project from 1823, but after years of disputes with his engineer Joseph Clement and rising costs, work stopped in 1833 with only a demonstration piece built. In 1991 the Science Museum in London completed Difference Engine No. 2 from Babbage\'s later drawings, and it worked to 31 digits.',
    ],
    led: 'While the Difference Engine stalled, Babbage designed something far more general: a machine that could be programmed for any calculation.',
    src: [['Difference engine (Wikipedia)', W('Difference_engine')], ['Charles Babbage (Wikipedia)', W('Charles_Babbage')], ['The Engines (Computer History Museum)', 'https://www.computerhistory.org/babbage/engines/']],
  },
  noteg: {
    story: [
      'From 1834 Babbage worked on the Analytical Engine. It had a store for numbers (memory), a mill for working on them (a processor), and it would be programmed with punched cards like Jacquard\'s, including the ability to repeat steps and to choose between paths depending on a result. It was never built.',
      'In 1842 the Italian engineer Luigi Menabrea published a description of it in French. Ada Lovelace translated it into English in 1843 and added a series of notes, labelled A to G, that were longer than the article. Note G laid out, as a table, how the engine would calculate the Bernoulli numbers, with variables and a repeated section.',
      'Lovelace also wrote about what such a machine could mean. She suggested it might act on things other than numbers, such as musical notes, if their relationships could be expressed in symbols, and she argued that the engine could only do what we know how to order it to do. Historians still debate how much of the program was hers, but the vision in the notes is her own.',
    ],
    led: 'Programs could now be written on paper. Getting signals and symbols to travel fast over distance came next, with the telegraph.',
    src: [['Ada Lovelace (Wikipedia)', W('Ada_Lovelace')], ['Note G (Wikipedia)', W('Note_G')], ['Analytical engine (Wikipedia)', W('Analytical_engine')], ['Ada Lovelace (Computer History Museum)', 'https://www.computerhistory.org/babbage/adalovelace/']],
  },
  morse: {
    story: [
      'Several inventors built electric telegraphs in the 1830s, including Cooke and Wheatstone in Britain. In the United States, Samuel Morse and Alfred Vail developed a simple system: one wire, a key that closes the circuit, and a code of short and long pulses.',
      'In 1844 Morse sent "What hath God wrought" from the US Capitol in Washington to Baltimore. Telegraph lines spread along railways, and in 1858 the first transatlantic cable carried messages for a few weeks before failing; a lasting link followed in 1866.',
      'The code itself was smart design. Vail is often credited with giving the shortest codes to the most common letters, reportedly checking a printer\'s type cases to see which letters were used most. Encoding text as pulses, and making frequent symbols cheap, are ideas at the heart of modern data compression.',
    ],
    led: 'Signals could be on or off. A mathematician soon showed that on/off logic could express reasoning itself.',
    src: [['Morse code (Wikipedia)', W('Morse_code')], ['Electrical telegraph (Wikipedia)', W('Electrical_telegraph')], ['What hath God wrought (Wikipedia)', W('What_hath_God_wrought')]],
  },
  logic: {
    story: [
      'George Boole was a largely self-taught mathematician who became a professor in Cork. In 1854 he published An Investigation of the Laws of Thought, treating logic as a kind of algebra in which variables are true or false and are combined with operations we now call AND, OR and NOT.',
      'For decades it was a branch of philosophy and mathematics. Then, in his 1937 master\'s thesis, Claude Shannon showed that circuits of relays and switches behave exactly like Boole\'s algebra. Engineers could design a circuit by writing and simplifying a logical formula, then build it.',
      'Today every chip is made of logic gates that implement Boole\'s operations, billions of them, switching billions of times a second. When you write an if statement or combine conditions with && and ||, you are writing Boolean algebra.',
    ],
    led: 'Logic gave a way to decide. To handle mountains of data, people turned back to punched cards, this time with electricity.',
    src: [['George Boole (Stanford Encyclopedia of Philosophy)', SEP('boole')], ['Boolean algebra (Wikipedia)', W('Boolean_algebra')], ['A Symbolic Analysis of Relay and Switching Circuits (Wikipedia)', W('A_Symbolic_Analysis_of_Relay_and_Switching_Circuits')]],
  },
  census: {
    story: [
      'The 1880 US census took years to tabulate by hand. With the population growing fast, officials feared the 1890 count would not be finished before the next one was due. Herman Hollerith, who had worked on the census, designed an electric tabulating system.',
      'Each person\'s answers were punched as holes in a card. In the tabulator, spring-loaded pins pressed down on the card; where there was a hole, a pin dipped into a cup of mercury, completing a circuit that advanced a counter dial. Sorting boxes could open automatically to group cards.',
      'The 1890 population count was announced in a matter of weeks. Hollerith founded the Tabulating Machine Company in 1896, which through mergers became IBM in 1924. Punched cards remained the main way to feed data and programs into computers until the 1970s.',
    ],
    led: 'Machines could count and sort. A young mathematician then asked a deeper question: what, in principle, can any machine compute?',
    src: [['Herman Hollerith (Wikipedia)', W('Herman_Hollerith')], ['Tabulating machine (Wikipedia)', W('Tabulating_machine')], ['1890 United States census (Wikipedia)', W('1890_United_States_census')], ['The punched card (IBM History)', 'https://www.ibm.com/history/punched-card']],
  },
  typeart: {
    story: [
      'Typewriters became common in offices in the 1880s and 1890s. Because each key strikes in a fixed-width cell and each return moves down one line, a typed page is a grid, and typists soon discovered they could draw with it.',
      'A butterfly typed by Flora Stacey in 1898 is often cited as one of the earliest known examples. Typing magazines and competitions featured borders, ornaments and portraits. Artists later used typewriters for concrete poetry and detailed pictures, overstriking letters to make darker tones.',
      'The key ideas of character art are all here: a fixed grid, a palette of characters chosen for their shape and darkness, and pictures built cell by cell. Teletype operators kept the craft going, and computer printers and screens inherited it.',
    ],
    led: 'Character art moved from typewriters to teleprinters and computer printouts, and ASCII would later give it a standard set of 95 printable characters.',
    src: [['Typewriter art (Wikipedia)', W('Typewriter_art')], ['ASCII art: history (Wikipedia)', W('ASCII_art')], ['Concrete poetry (Wikipedia)', W('Concrete_poetry')]],
  },
  turing: {
    story: [
      'In 1936 Alan Turing, aged 24, published On Computable Numbers, with an Application to the Entscheidungsproblem. He was answering a question posed by David Hilbert: is there a mechanical method that can decide whether any mathematical statement is provable?',
      'To make "mechanical method" precise, Turing imagined a simple machine: an endless tape of symbols, a head that reads and writes one symbol at a time, and a short table of rules. He argued that anything a person can compute by following rules can be computed by such a machine, and he showed that a single universal machine can imitate any other if given its rule table as input. That is the idea of software.',
      'He also proved that some questions cannot be decided by any machine, such as whether an arbitrary program will ever stop. Alonzo Church reached the same limit by a different route. Turing went on to work at Bletchley Park on breaking codes, designed the ACE computer, and in 1950 proposed what became known as the Turing test.',
    ],
    led: 'Theory said a universal machine was possible. Within a few years, engineers in several countries built real ones.',
    src: [['On Computable Numbers, Turing\'s original 1936 paper (PDF copy, University of Virginia)', 'https://www.cs.virginia.edu/~robins/Turing_Paper_1936.pdf'], ['Turing machines (Stanford Encyclopedia of Philosophy)', SEP('turing-machine')], ['Alan Turing (Stanford Encyclopedia of Philosophy)', SEP('turing')], ['Alan Turing (Wikipedia)', W('Alan_Turing')]],
  },
  zuse: {
    story: [
      'Konrad Zuse worked as a structural engineer in Berlin and was tired of long calculations. In his parents\' living room he built the Z1 (1938), a mechanical binary computer made of sliding metal plates, then the Z2 using relays.',
      'The Z3, finished in 1941, used about 2,600 telephone relays, binary floating-point arithmetic and a program punched on discarded 35 mm film. It was the first working programmable, fully automatic digital computer. It lacked conditional jumps, though it was later shown to be Turing-complete in principle with tricks. The original was destroyed in a bombing raid in 1943.',
      'Zuse also designed Plankalkül between 1942 and 1945, a high-level programming language with arrays, records and loops, years ahead of its time. After the war he founded one of the first computer companies, and his Z4 was used at ETH Zurich from 1950.',
    ],
    led: 'In Britain, war work was pushing electronics further, with valves instead of relays.',
    src: [['Z3 (computer) (Wikipedia)', W('Z3_(computer)')], ['Konrad Zuse (Wikipedia)', W('Konrad_Zuse')], ['Plankalkül (Wikipedia)', W('Plankalk%C3%BCl')]],
  },
  colossus: {
    story: [
      'German high command sent its most secret messages with the Lorenz cipher machine, which codebreakers at Bletchley Park nicknamed Tunny. Breaking it by hand was too slow. Mathematician Max Newman\'s section needed a machine to test cipher wheel settings quickly.',
      'Tommy Flowers, an engineer at the Post Office Research Station at Dollis Hill, believed large numbers of valves could run reliably if never switched off. Against doubts, he built Colossus, which began work in early 1944. The improved Mark 2, with about 2,400 valves, was ready days before D-Day.',
      'Colossus read message tape optically at about 5,000 characters a second and counted statistics for each setting it tried. It could be reconfigured with switches and plugs, but did not store a program in memory. After the war most machines were destroyed and the project stayed secret until the 1970s. A working rebuild, led by Tony Sale, runs at The National Museum of Computing at Bletchley Park.',
    ],
    led: 'Across the Atlantic, ENIAC showed what a general electronic computer could do in public.',
    src: [['Colossus (The National Museum of Computing)', 'https://www.tnmoc.org/colossus'], ['Colossus computer (Wikipedia)', W('Colossus_computer')], ['Tommy Flowers (Wikipedia)', W('Tommy_Flowers')]],
  },
  eniac: {
    story: [
      'ENIAC was built at the University of Pennsylvania for the US Army to calculate artillery firing tables. Designed by J. Presper Eckert and John Mauchly, it was completed in late 1945 and announced to the public in February 1946. It filled a large room, used about 17,500 vacuum tubes and could do roughly 5,000 additions a second.',
      'It was programmed by setting switches and connecting cables between units, a job that could take days. The first programmers, Kathleen McNulty, Jean Jennings, Betty Snyder, Marlyn Wescoff, Frances Bilas and Ruth Lichterman, worked out how from wiring diagrams. For decades their role was overlooked; photos often showed them without names.',
      'ENIAC was later modified to run instructions stored in a form of read-only memory, which made it much quicker to reprogram. It ran until 1955. Its builders went on to found the company that made UNIVAC, one of the first commercial computers.',
    ],
    led: 'Rewiring for every new problem was the bottleneck. The fix was to keep the program in memory.',
    src: [['ENIAC (Wikipedia)', W('ENIAC')], ['ENIAC programmers (Wikipedia)', W('ENIAC#Programmers')], ['ENIAC (Penn Engineering)', 'https://www.seas.upenn.edu/about/history-heritage/eniac/']],
  },
  stored: {
    story: [
      'While ENIAC was being built, its team was already designing a successor, EDVAC. John von Neumann joined the discussions and in June 1945 wrote the First Draft of a Report on the EDVAC. It described a machine with a single memory holding both instructions and data, a central arithmetic unit, control, and input and output.',
      'The report carried only von Neumann\'s name, which upset Eckert and Mauchly, and because it circulated freely it also affected patent claims. Its design became known as the von Neumann architecture; many historians prefer "stored-program computer" to credit the whole group.',
      'The first machine to run a program from electronic memory was the Manchester Baby, on 21 June 1948. It stored bits as dots on a cathode-ray tube, invented by Freddie Williams and Tom Kilburn. Cambridge\'s EDSAC, led by Maurice Wilkes, ran from May 1949 and gave scientists a regular computing service, with a library of shared subroutines.',
    ],
    led: 'With programs in memory, people needed ways to write them that were less painful than raw numbers.',
    src: [['First Draft of a Report on the EDVAC (Wikipedia)', W('First_Draft_of_a_Report_on_the_EDVAC')], ['Manchester Baby (Wikipedia)', W('Manchester_Baby')], ['EDSAC (Wikipedia)', W('EDSAC')], ['Von Neumann architecture (Wikipedia)', W('Von_Neumann_architecture')]],
  },
  assembly: {
    story: [
      'Early stored-program computers were programmed in numbers: each instruction was a code, each memory address a number. Programmers wrote on coding sheets, then punched the numbers onto tape. One wrong digit could crash the machine.',
      'Kathleen Booth, working with Andrew Booth on the ARC computers in Britain, described a symbolic notation for instructions in 1947 that is often cited as the first assembly language. At Cambridge, David Wheeler wrote EDSAC\'s initial orders, a small program that read instructions written with letters and converted them as it loaded them.',
      'An assembler translates short names, like ADD, LOAD and JUMP, and labels for memory locations into machine code. Every compiler still produces something close to assembly underneath, and developers read it when hunting for bugs or speed.',
    ],
    led: 'Assembly still meant thinking like the machine. Grace Hopper pushed for programs written in something closer to human language.',
    src: [['Assembly language (Wikipedia)', W('Assembly_language')], ['Kathleen Booth (Wikipedia)', W('Kathleen_Booth')], ['David Wheeler (computer scientist) (Wikipedia)', W('David_Wheeler_(computer_scientist)')]],
  },
  bits: {
    story: [
      'In 1948 Claude Shannon, at Bell Labs, published A Mathematical Theory of Communication. It showed how to measure information: the bit, a word suggested by his colleague John Tukey, is the information in one yes-or-no choice.',
      'Shannon proved that every noisy channel has a maximum rate at which information can be sent reliably, and that clever coding can get close to it. This laid the foundation for data compression, error-correcting codes, modems, mobile networks and streaming video.',
      'The same year, also at Bell Labs, the transistor was demonstrated publicly. Smaller and more reliable than valves, transistors would soon make computers faster and cheaper. Information theory and the transistor together made the digital age possible.',
    ],
    led: 'With bits as the common currency, programmers could start building tools that translated human ideas into them automatically.',
    src: [['A Mathematical Theory of Communication (Wikipedia)', W('A_Mathematical_Theory_of_Communication')], ['Claude Shannon (Wikipedia)', W('Claude_Shannon')], ['Bit (Wikipedia)', W('Bit')]],
  },
  compiler: {
    story: [
      'Grace Hopper was a mathematician and US Navy officer who programmed the Harvard Mark I during the war, then joined the company building UNIVAC. She saw programmers copying the same pieces of code by hand again and again.',
      'In 1952 she wrote the A-0 system, which took a list of calls to stored routines and assembled them into a complete machine program. It is often called the first compiler, though it worked more like what we would now call a linker. Many people at the time did not believe a computer could write programs.',
      'Hopper then led work on FLOW-MATIC, which used English words for business tasks. She argued that programs should be written in a language people could read, an idea that shaped COBOL. She is also remembered for popularising the story of a moth found in a relay, taped into a logbook as the "first actual case of bug being found".',
    ],
    led: 'Compilers proved the idea. Next came full programming languages, for scientists, for AI researchers and for business.',
    src: [['Grace Hopper (Wikipedia)', W('Grace_Hopper')], ['A-0 System (Wikipedia)', W('A-0_System')], ['Grace Murray Hopper (Computer History Museum)', 'https://www.computerhistory.org/fellowawards/hall/grace-murray-hopper/']],
  },
  fortran: {
    story: [
      'In 1954 John Backus proposed to IBM a language that would let scientists write formulas in something like ordinary mathematics. Many doubted a compiler could produce code as fast as an expert writing by hand.',
      'His team released FORTRAN (FORmula TRANslation) for the IBM 704 in 1957. Its compiler did serious optimisation, and the generated programs ran nearly as fast as hand-written ones. Programs that had needed a thousand machine instructions could be written in a few dozen lines.',
      'FORTRAN spread fast through universities and labs, and versions of it are still used for weather forecasts, physics and engineering simulations. It also showed that the cost of software, not hardware, was becoming the main problem in computing.',
    ],
    led: 'FORTRAN was built for numbers. At MIT, John McCarthy wanted a language for symbols and reasoning.',
    src: [['Fortran (Wikipedia)', W('Fortran')], ['John Backus (Wikipedia)', W('John_Backus')], ['Fortran (IBM History)', 'https://www.ibm.com/history/fortran']],
  },
  lisp: {
    story: [
      'John McCarthy, who coined the term "artificial intelligence" for a 1956 workshop, designed LISP at MIT in 1958 and described it in a 1960 paper. It is built on lists, and on functions that can take other functions as input.',
      'His student Steve Russell noticed that McCarthy\'s eval function, which defined how LISP runs LISP code, could be turned into a working interpreter. LISP also introduced automatic garbage collection, recursion as a normal tool and the read-eval-print loop for trying code interactively.',
      'LISP became the main language of AI research for decades. Scheme, Common Lisp and Clojure carry it on, and its ideas, such as first-class functions, map and reduce, and closures, are now part of JavaScript, Python and most modern languages.',
    ],
    led: 'Languages multiplied. Meanwhile, hackers at MIT showed that computers could be for play too.',
    src: [['Lisp (programming language) (Wikipedia)', W('Lisp_(programming_language)')], ['John McCarthy (Wikipedia)', W('John_McCarthy_(computer_scientist)')], ['Recursive Functions of Symbolic Expressions (McCarthy, 1960, Stanford)', 'http://www-formal.stanford.edu/jmc/recursive.html']],
  },
  cobol: {
    story: [
      'By the late 1950s, every computer maker had its own languages, and businesses could not move programs between machines. In 1959 a meeting at the US Department of Defense led to CODASYL, a committee of manufacturers and users, to design a common business language.',
      'The result, COBOL, drew heavily on Grace Hopper\'s FLOW-MATIC and IBM\'s COMTRAN. Jean Sammet was one of its key designers. COBOL used English words and long names, and separated the description of data from the procedure that works on it.',
      'COBOL became the language of payroll, banking, insurance and government records. Billions of lines are still running. When many old systems needed fixing around the year 2000, and again during sudden demand in 2020, COBOL skills were suddenly in demand.',
    ],
    led: 'Business had its language. Computer scientists wanted one to publish algorithms in, clearly and exactly.',
    src: [['COBOL (Wikipedia)', W('COBOL')], ['FLOW-MATIC (Wikipedia)', W('FLOW-MATIC')], ['Jean E. Sammet (Wikipedia)', W('Jean_E._Sammet')]],
  },
  algol: {
    story: [
      'In 1958 European and American computer scientists met in Zurich to design an international algorithmic language. ALGOL 58 led to the much more influential ALGOL 60, whose report was edited by Peter Naur.',
      'The report defined the language\'s grammar with a precise notation, now called Backus–Naur form, based on work by John Backus. It is still used to specify programming languages and file formats. ALGOL 60 had nested blocks with local variables, recursive procedures and clear if/then/else structure.',
      'ALGOL saw limited commercial use, especially in the US, but it became the standard way to publish algorithms in journals. Its descendants include Pascal, Simula (the first object-oriented language), C and, through C, most of today\'s popular languages.',
    ],
    led: 'Languages were improving, but programmers still waited hours for a result. Time-sharing changed how it felt to use a computer.',
    src: [['ALGOL 60 (Wikipedia)', W('ALGOL_60')], ['Backus–Naur form (Wikipedia)', W('Backus%E2%80%93Naur_form')], ['Peter Naur (Wikipedia)', W('Peter_Naur')]],
  },
  timeshare: {
    story: [
      'In batch processing, you handed in a deck of punched cards and came back hours later for a printout, often to find a typing mistake. John McCarthy and others proposed sharing one computer among many users by switching between them very quickly.',
      'Fernando Corbató\'s team at MIT demonstrated the Compatible Time-Sharing System in 1961. Users at typewriter terminals could edit, run and fix programs interactively. CTSS also had one of the first password systems and an early messaging command, a forerunner of email.',
      'Time-sharing led to Project MAC and the Multics operating system, which inspired Unix. At Dartmouth, time-sharing made BASIC practical for students. The dream of computing as a utility, shared by many, returned decades later as the cloud.',
    ],
    led: 'Interactive computers and graphical screens arrived together, and some of the first uses were games and drawing.',
    src: [['Compatible Time-Sharing System (Wikipedia)', W('Compatible_Time-Sharing_System')], ['Time-sharing (Wikipedia)', W('Time-sharing')], ['Fernando J. Corbató (Wikipedia)', W('Fernando_J._Corbat%C3%B3')]],
  },
  spacewar: {
    story: [
      'In 1961 MIT received a DEC PDP-1, a relatively small computer with a round vector display. A group of students and staff, led by Steve Russell with Martin Graetz and Wayne Wiitanen, wrote Spacewar! for it, finishing the first version in early 1962.',
      'Two ships, the needle and the wedge, battle around a star whose gravity pulls them in. Dan Edwards added the gravity, Peter Samson wrote the accurate background starfield called the Expensive Planetarium, and others added hyperspace. Players built control boxes because the console switches were tiring.',
      'Spacewar! was shared freely on paper tape and spread to almost every PDP-1 and to many other computers. It inspired the first coin-operated video games and showed that a computer could be a creative, playful medium.',
    ],
    led: 'Games and graphics needed a common way to represent text across machines: ASCII.',
    src: [['Spacewar! (Wikipedia)', W('Spacewar!')], ['Spacewar! (Computer History Museum)', 'https://www.computerhistory.org/pdp-1/spacewar/']],
  },
  ascii: {
    story: [
      'Before 1963, computer and teleprinter makers each used their own character codes, so text from one machine was gibberish on another. An American Standards Association committee, with Bob Bemer among its influential members, created the American Standard Code for Information Interchange.',
      'ASCII uses 7 bits for 128 codes: 33 control codes, like line feed and carriage return, inherited from teleprinters, and 95 printable characters including the space. Its layout is clever: digits 0 to 9 have codes ending in their own values in binary, and upper and lower case letters differ by a single bit.',
      'Lowercase letters were added in the 1967 revision. ASCII became the base of nearly every character set since, including Unicode, whose first 128 characters are ASCII. Its 95 printable characters are exactly the palette that ASCII art, and Codel, draws with.',
    ],
    led: 'With a standard alphabet, text could travel between machines. At the same time, Sketchpad showed that pictures could be drawn interactively.',
    src: [['ASCII (Wikipedia)', W('ASCII')], ['Bob Bemer (Wikipedia)', W('Bob_Bemer')], ['ASCII art (Wikipedia)', W('ASCII_art')]],
  },
  sketch: {
    story: [
      'For his 1963 PhD at MIT, Ivan Sutherland built Sketchpad on the TX-2 computer. Users drew directly on the screen with a light pen, creating lines and circles that could be moved, resized and copied.',
      'Sketchpad introduced ideas that are now everywhere: constraints, such as keeping two lines parallel; master drawings and instances, an early form of objects; zooming; and a direct, visual way of working with a computer.',
      'It inspired computer-aided design, graphical user interfaces and object-oriented programming. Sutherland went on to pioneer virtual-reality headsets and co-founded a computer graphics company, and he received the Turing Award in 1988.',
    ],
    led: 'Graphics were still for labs. To bring programming to everyone, two Dartmouth professors designed BASIC.',
    src: [['Sketchpad (Wikipedia)', W('Sketchpad')], ['Ivan Sutherland (Wikipedia)', W('Ivan_Sutherland')], ['Sketchpad thesis (University of Cambridge technical report, PDF)', 'https://www.cl.cam.ac.uk/techreports/UCAM-CL-TR-574.pdf']],
  },
  basic: {
    story: [
      'John Kemeny and Thomas Kurtz at Dartmouth College wanted every student, not just science majors, to use a computer. On 1 May 1964 the first BASIC programs ran on the Dartmouth Time-Sharing System.',
      'BASIC (Beginner\'s All-purpose Symbolic Instruction Code) had numbered lines, simple commands like PRINT, INPUT, IF and GOTO, and quick feedback from a terminal. Dartmouth made the compiler free to use, and it spread to other schools and computer makers.',
      'In the 1970s, small BASIC interpreters were written for microcomputers. A version written by Bill Gates and Paul Allen for the Altair 8800 launched Microsoft. Most home computers of the 1980s started up straight into BASIC, so millions of people wrote their first program in it.',
    ],
    led: 'People were learning to program, and their computers were starting to talk to each other over a new network.',
    src: [['BASIC (Wikipedia)', W('BASIC')], ['Dartmouth BASIC (Wikipedia)', W('Dartmouth_BASIC')], ['BASIC at 50 (Dartmouth)', 'https://www.dartmouth.edu/basicfifty/']],
  },
  arpanet: {
    story: [
      'The US Advanced Research Projects Agency funded a network to let research computers share resources. It used packet switching, an idea developed independently by Paul Baran in the US and Donald Davies in the UK: messages are cut into small blocks that travel separately and are reassembled.',
      'On 29 October 1969, Charley Kline at UCLA tried to log in to a computer at the Stanford Research Institute. The system crashed after "LO", the first two letters of LOGIN; an hour later the full login worked. By the end of the year four sites were connected.',
      'Email arrived on ARPANET in 1971, when Ray Tomlinson picked the @ sign to separate user from host. In the 1970s Vint Cerf and Bob Kahn designed TCP/IP so that different networks could join into one internet, and ARPANET switched to it on 1 January 1983.',
    ],
    led: 'Networks were growing up in labs. In the same years, a mathematician\'s game and a new operating system changed what programs looked like.',
    src: [['ARPANET (Wikipedia)', W('ARPANET')], ['Packet switching (Wikipedia)', W('Packet_switching')], ['Internet history 1962 to 1992 (Computer History Museum)', 'https://www.computerhistory.org/internethistory/']],
  },
  unix: {
    story: [
      'Bell Labs pulled out of the Multics project in 1969. Ken Thompson, missing the interactive environment, wrote a small operating system on a little-used PDP-7. Colleagues joined in, and the name Unix was a pun on Multics.',
      'Dennis Ritchie created the C language around 1972, evolving it from Thompson\'s B. In 1973 the Unix kernel was rewritten in C, which made it portable to new hardware. Doug McIlroy\'s pipes let users chain small programs, each doing one thing well, a philosophy that became famous.',
      'Because of legal limits on AT&T\'s business, Unix was licensed cheaply to universities, and Berkeley produced its own version, BSD. Kernighan and Ritchie\'s 1978 book, The C Programming Language, opened with the program that prints "hello, world". Linux, macOS, iOS and Android all follow the Unix model.',
    ],
    led: 'Unix and C took over servers and universities. At Xerox PARC, another team was inventing the personal computer you point and click.',
    src: [['Unix (Wikipedia)', W('Unix')], ['C (programming language) (Wikipedia)', W('C_(programming_language)')], ['The Development of the C Language, by Dennis Ritchie (Nokia Bell Labs)', 'https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html']],
  },
  life: {
    story: [
      'The mathematician John Horton Conway spent years looking for simple rules that would give unpredictable, lifelike behaviour on a grid. In October 1970 Martin Gardner described the result, the Game of Life, in his Mathematical Games column in Scientific American.',
      'Each cell is alive or dead. A live cell with two or three live neighbours survives; a dead cell with exactly three comes alive; everything else dies or stays dead. From these rules come still lifes, blinkers, gliders that walk across the grid, and guns that fire gliders forever.',
      'Readers ran Life on computers all over the world, using up a lot of expensive computer time. It was later shown that Life can simulate a universal Turing machine. It is a favourite first project for learning grids, loops and rules, just like a Codel puzzle.',
    ],
    led: 'Life showed tiny rules making big pictures. Arcades showed that people would pay to play with computers.',
    src: [['Conway\'s Game of Life (Wikipedia)', W('Conway%27s_Game_of_Life')], ['Glider (Wikipedia)', W('Glider_(Conway%27s_Game_of_Life)')], ['John Horton Conway (Wikipedia)', W('John_Horton_Conway')]],
  },
  pong: {
    story: [
      'Nolan Bushnell and Ted Dabney founded Atari in 1972. Bushnell asked new engineer Allan Alcorn to build a simple tennis game as a practice project, inspired by a ping-pong game on the Magnavox Odyssey, the first home console, designed by Ralph Baer.',
      'Alcorn\'s Pong added sound and a ball that changes angle depending on where it hits the paddle. A prototype in Andy Capp\'s Tavern in Sunnyvale was so popular that, the story goes, it stopped working because the coin box overflowed.',
      'Pong was built from discrete logic chips, not a programmable processor, but it started the arcade industry. A home version sold through Sears in 1975. Its rules, move the ball, bounce off walls and paddles, keep score, remain a classic first game to code.',
    ],
    led: 'Arcades brought games to the public. Soon computers came home, with BASIC built in.',
    src: [['Pong (Wikipedia)', W('Pong')], ['Magnavox Odyssey (Wikipedia)', W('Magnavox_Odyssey')], ['Ralph H. Baer (Wikipedia)', W('Ralph_H._Baer')]],
  },
  alto: {
    story: [
      'On 9 December 1968, Douglas Engelbart and his team at SRI gave a live demonstration of the mouse, hypertext links, shared editing on screen and video conferencing. It is remembered as the Mother of All Demos.',
      'At Xerox\'s Palo Alto Research Center, founded in 1970, researchers built the Alto in 1973: a computer for one person, with a mouse, a high-resolution bitmapped screen showing windows and fonts, and a connection to Ethernet, also invented at PARC. Laser printing came from the same lab.',
      'Alan Kay\'s group developed Smalltalk, a language and environment where everything is an object sending messages to other objects, with overlapping windows and menus. Xerox never sold the Alto widely, but Steve Jobs and Apple engineers visited in 1979, and the ideas spread through the Macintosh and Windows.',
    ],
    led: 'Graphical ideas waited for cheaper hardware. In the meantime, simpler home computers were arriving in millions of houses.',
    src: [['Xerox Alto (Wikipedia)', W('Xerox_Alto')], ['Smalltalk (Wikipedia)', W('Smalltalk')], ['The Mother of All Demos (Wikipedia)', W('The_Mother_of_All_Demos')], ['Xerox Alto (Computer History Museum)', 'https://www.computerhistory.org/revolution/input-output/14/347']],
  },
  home: {
    story: [
      'Microprocessors, whole processors on one chip, appeared in the early 1970s. Hobbyist kits like the Altair 8800 in 1975 sold to enthusiasts. In 1977 three ready-made computers launched: the Apple II, the Commodore PET and the Tandy TRS-80, later called the 1977 trinity.',
      'In the early 1980s, the Sinclair ZX Spectrum, Commodore 64, BBC Micro and many others brought prices down further. They plugged into a television and started up in BASIC. Magazines printed program listings that readers typed in line by line, learning by fixing their mistakes.',
      'Character graphics were central. Commodore machines had PETSCII, with lines, blocks, corners and card suits on the keyboard, and Teletext and other systems built pictures from block characters. Drawing with characters was simply how home computers made art.',
    ],
    led: 'One line of BASIC on these machines became famous for drawing an endless maze.',
    src: [['Home computer (Wikipedia)', W('Home_computer')], ['Apple II (Wikipedia)', W('Apple_II')], ['PETSCII (Wikipedia)', W('PETSCII')]],
  },
  maze: {
    story: [
      'The one-line program 10 PRINT CHR$(205.5+RND(1)); : GOTO 10 appeared in Commodore manuals and magazines in the early 1980s. On the Commodore 64 it prints one of two diagonal line characters at random, over and over, and a maze fills the screen.',
      'In 2012 ten authors, including Nick Montfort and Ian Bogost, published a whole book about it, called 10 PRINT. They used this single line to explore randomness, mazes, BASIC, the Commodore 64 and the culture of home computing.',
      'It is a perfect example of generative art: the rule is tiny, the result is surprising and different every time. Codel\'s maze hit recreates it with draw(x, y) and a seeded random choice per cell.',
    ],
    led: 'Programmers kept pushing these machines to their limits, and a whole art scene grew around it: the demoscene.',
    src: [['10 PRINT (official book site)', 'https://10print.org/'], ['Generative art (Wikipedia)', W('Generative_art')], ['PETSCII (Wikipedia)', W('PETSCII')]],
  },
  demo: {
    story: [
      'Software crackers in the early 1980s added animated intro screens to the games they copied, showing off their names and skills. Those intros grew into a scene of their own: groups making real-time audiovisual shows, called demos, purely to impress.',
      'Demosceners on the Commodore 64, Amiga, Atari ST and PC invented effects like plasmas, rotozoomers, sine scrollers and tunnels, squeezing them out of very limited hardware with clever maths and assembly code. Parties such as Assembly in Finland and The Party in Denmark held competitions.',
      'Size-limited categories pushed this further: whole worlds in 64 kilobytes, then in 4 kilobytes or less. Several countries, including Finland, Germany and Poland, have listed the demoscene as part of their national intangible cultural heritage. Many game developers started there.',
    ],
    led: 'While demos flashed on screens, modem users were trading art made of text on bulletin boards.',
    src: [['Demoscene (Wikipedia)', W('Demoscene')], ['Pouet: the demoscene archive', 'https://www.pouet.net/'], ['scene.org: the demoscene file archive', 'https://scene.org/']],
  },
  ansi: {
    story: [
      'From the late 1970s, people ran bulletin board systems (BBSes) on home computers connected to phone lines. Callers dialled in with modems to read messages and download files, one at a time, in text.',
      'IBM PCs had an extended character set, code page 437, with shaded blocks and line-drawing characters, and ANSI escape codes added 16 colours. Artists used them to draw logos, menus and pictures, and art groups such as ACiD and iCE released monthly packs of their work.',
      'Pure ASCII art, using only the 95 printable characters, flourished on Usenet and in email, with styles and signatures that artists recognised. The scene is still active today, and its techniques, picking characters for shape and tone, are the same ones Codel players use.',
    ],
    led: 'Text art lived on dial-up boards. In 1991 a new system linked documents across the internet: the World Wide Web.',
    src: [['ANSI art (Wikipedia)', W('ANSI_art')], ['Bulletin board system (Wikipedia)', W('Bulletin_board_system')], ['Sixteen Colors ANSI art archive', 'https://16colo.rs/'], ['ASCII art (Wikipedia)', W('ASCII_art')]],
  },
  mac: {
    story: [
      'Apple\'s Lisa, launched in 1983, had a graphical interface but cost far too much. The Macintosh, introduced in January 1984, brought windows, icons, menus and a mouse to a mass-market machine, with the help of a famous TV advert.',
      'Susan Kare designed its icons and fonts on tiny grids of pixels. Bill Atkinson wrote the graphics system and MacPaint, Andy Hertzfeld much of the system software. With the LaserWriter printer and page-layout software, the Mac created desktop publishing.',
      'Microsoft released Windows 1.0 in 1985. Windows 3.0 in 1990 and Windows 95 made the graphical interface standard on PCs worldwide. Yet the command line never disappeared: programmers still use terminals, which is where character art survived.',
    ],
    led: 'Personal computers were everywhere. Next they needed a simple way to share information with each other.',
    src: [['Macintosh 128K (Wikipedia)', W('Macintosh_128K')], ['Susan Kare (Wikipedia)', W('Susan_Kare')], ['Windows 1.0 (Wikipedia)', W('Windows_1.0')]],
  },
  web: {
    story: [
      'At CERN, the European physics lab, Tim Berners-Lee wrote a proposal in March 1989 for an information system using hypertext over the internet. With Robert Cailliau he built the first web server and browser on a NeXT computer in 1990.',
      'The web combined three simple ideas: HTML for writing pages, URLs for naming them, and HTTP for fetching them. The first website, explaining the project, went public in 1991. In April 1993 CERN put the web software in the public domain, free for anyone to use.',
      'Mosaic, a graphical browser released in 1993, made the web popular, and Netscape followed. Berners-Lee founded the World Wide Web Consortium (W3C) in 1994 to develop open standards. Codel, like every website, runs on those same three ideas.',
    ],
    led: 'Pages were static at first. In 1995 Netscape wanted a scripting language to make them interactive.',
    src: [['A Little History of the World Wide Web (W3C)', 'https://www.w3.org/History.html'], ['The first website (CERN)', 'http://info.cern.ch/'], ['World Wide Web (Wikipedia)', W('World_Wide_Web')], ['Tim Berners-Lee (W3C)', 'https://www.w3.org/People/Berners-Lee/']],
  },
  linux: {
    story: [
      'In 1983 Richard Stallman announced the GNU project to build a complete free operating system compatible with Unix. Its free software licence, the GNU GPL, lets anyone use, study, change and share a program, as long as they pass on the same freedoms.',
      'By 1991 GNU had compilers, editors and tools but no finished kernel. Linus Torvalds, a student in Helsinki, posted in August 1991 that he was writing a free operating system "just a hobby". He soon released it under the GPL, and developers around the world sent improvements.',
      'Combined with GNU tools, Linux became a full operating system. In 1998 the term "open source" was introduced and the Open Source Initiative founded. Today Linux runs most web servers, all of the top supercomputers, and, inside Android, billions of phones.',
    ],
    led: 'Free and open tools spread, and so did friendly languages built by communities, like Python.',
    src: [['Linux (Wikipedia)', W('Linux')], ['The GNU Project, by Richard Stallman (gnu.org)', 'https://www.gnu.org/gnu/thegnuproject.html'], ['History of the OSI (Open Source Initiative)', 'https://opensource.org/history']],
  },
  python: {
    story: [
      'Guido van Rossum began Python over the Christmas holidays of 1989 at CWI, a research institute in Amsterdam, as a successor to a teaching language called ABC. He published version 0.9.0 in February 1991.',
      'Python uses indentation to show structure, so code looks the way it runs. It comes with a large standard library. The Zen of Python, a short list of guiding sayings, includes "Readability counts".',
      'Scientists adopted Python with NumPy and SciPy, then data analysts with pandas. When deep learning took off, its main tools, such as TensorFlow and PyTorch, offered Python first. Today it is one of the most popular programming languages in the world and a common first language in schools.',
    ],
    led: 'Languages and tools were open and free. To run them for everyone, companies started renting out computers over the internet.',
    src: [['History and License (python.org)', 'https://docs.python.org/3/license.html'], ['Python (programming language) (Wikipedia)', W('Python_(programming_language)')], ['PEP 20: The Zen of Python (python.org)', 'https://peps.python.org/pep-0020/']],
  },
  js: {
    story: [
      'In May 1995, Brendan Eich at Netscape created the first version of JavaScript in about ten days. Netscape wanted a scripting language for the browser that looked like Java, which was in fashion, while Eich drew on Scheme for functions and Self for objects.',
      'It shipped in Netscape Navigator 2.0 later that year. Microsoft made a compatible version for Internet Explorer, and in 1997 the language was standardised as ECMAScript. For years it was seen as a toy for small effects.',
      'Then fast engines like Google\'s V8 (2008), web apps like Gmail, and Node.js (2009) for servers made JavaScript one of the most widely used languages in the world. Every Codel puzzle, toy and hit is written and run in JavaScript, inside your browser.',
    ],
    led: 'The web became a platform for apps. Behind it, code was increasingly shared in public.',
    src: [['JavaScript (Wikipedia)', W('JavaScript')], ['Brendan Eich (Wikipedia)', W('Brendan_Eich')], ['JavaScript (MDN Web Docs)', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript']],
  },
  cloud: {
    story: [
      'Companies used to buy and run their own servers, guessing how many they would need. In 2006 Amazon launched S3 for storage and then EC2 for renting virtual computers, paid for by the hour.',
      'Google, Microsoft and others followed. Developers could now start a server in minutes, add more when traffic grew and switch them off when it fell. Later services removed servers from view altogether: you upload a function and the provider runs it when needed.',
      'The cloud let small teams build services for millions of people, and made the internet\'s infrastructure more concentrated in a few companies. Codel itself runs on Cloudflare\'s network, close to players around the world.',
    ],
    led: 'Services lived in the cloud. Within a year, the device most people used to reach them changed too.',
    src: [['Amazon Web Services (Wikipedia)', W('Amazon_Web_Services')], ['Cloud computing (Wikipedia)', W('Cloud_computing')], ['Amazon S3 (Wikipedia)', W('Amazon_S3')]],
  },
  mobile: {
    story: [
      'Phones with email and apps existed before, such as BlackBerry and Nokia smartphones. In January 2007 Apple introduced the iPhone, with a large multi-touch screen and a full web browser; it went on sale that June.',
      'In 2008 Apple opened the App Store, and the first Android phone, the HTC Dream, launched with Google\'s Android operating system, which is built on Linux. Suddenly any developer could reach millions of people with an app.',
      'Smartphones became the main or only computer for billions of people. Designing for small touch screens changed how software looks and works, which is why Codel folds its menus and keeps every page on one screen.',
    ],
    led: 'With billions of phones and huge amounts of data online, a different way of programming became practical: learning from examples.',
    src: [['iPhone (1st generation) (Wikipedia)', W('IPhone_(1st_generation)')], ['Android (operating system) (Wikipedia)', W('Android_(operating_system)')], ['App Store (Apple) (Wikipedia)', W('App_Store_(Apple)')]],
  },
  open: {
    story: [
      'Sharing source code is as old as computing: early users\' groups swapped programs, and Spacewar! spread freely on tape. The free software movement of the 1980s and the open source movement of the late 1990s gave it licences and a name.',
      'In 2005 Linus Torvalds wrote Git, a distributed version control system, to manage Linux development. GitHub launched in 2008 as a website for hosting Git projects, adding pull requests, issues and profiles that made collaborating with strangers easy.',
      'Open source became the normal way to build software. Most applications are built on many open-source libraries. Code shared on public platforms also became training material for AI coding tools, which raised new questions about licences and credit.',
    ],
    led: 'Huge amounts of open code and data, plus fast chips, set the stage for machine learning.',
    src: [['GitHub (Wikipedia)', W('GitHub')], ['Git (Wikipedia)', W('Git')], ['Open-source software (Wikipedia)', W('Open-source_software')]],
  },
  ml: {
    story: [
      'In 1958 Frank Rosenblatt built the perceptron, a machine that learned to classify simple images by adjusting weights. Interest rose and fell over the decades. The backpropagation method, popularised in 1986 by Rumelhart, Hinton and Williams, made it possible to train networks with several layers.',
      'In 2012 AlexNet, by Alex Krizhevsky, Ilya Sutskever and Geoffrey Hinton, won the ImageNet image-recognition challenge by a large margin, trained on graphics cards. Deep learning quickly spread to speech, translation and games. Hinton, LeCun and Bengio received the 2018 Turing Award.',
      'In 2017 Google researchers published "Attention Is All You Need", introducing the transformer architecture. Trained on huge amounts of text, transformers became large language models that can write, translate and generate code.',
    ],
    led: 'Language models trained on code became coding assistants, which brings the story to today.',
    src: [['Perceptron (Wikipedia)', W('Perceptron')], ['AlexNet (Wikipedia)', W('AlexNet')], ['Attention Is All You Need (arXiv, 2017)', 'https://arxiv.org/abs/1706.03762'], ['Turing Award (Wikipedia)', W('Turing_Award')]],
  },
  ai: {
    story: [
      'In 2021 GitHub Copilot began suggesting code inside editors, powered by a language model trained on public code. In late 2022 ChatGPT made conversational AI widely known, and many developers began asking chat assistants to explain, write and fix code.',
      'By the mid-2020s, AI coding assistants could carry out longer tasks, running tests and editing many files. They are fast, but they make mistakes and can sound confident when wrong, so people still have to read, test and understand the code.',
      'This is where the long story arrives. Each step, from beads to gears, from cards to compilers, from BASIC to AI, made it easier to say what you want to a machine. The core skills stay the same: break a problem into rules, check the output, and keep it simple. Codel trains exactly those.',
    ],
    led: 'The next stop is yours: open the studio and make something.',
    src: [['GitHub Copilot (Wikipedia)', W('GitHub_Copilot')], ['Large language model (Wikipedia)', W('Large_language_model')], ['ChatGPT (Wikipedia)', W('ChatGPT')]],
  },

  // ---- runnable hits: where the idea came from ----
  'hit:lissajous': { src: [['Lissajous curve (Wikipedia)', W('Lissajous_curve')], ['Lissajous Curve (Wolfram MathWorld)', 'https://mathworld.wolfram.com/LissajousCurve.html']] },
  'hit:sierpinski': { src: [['Sierpiński triangle (Wikipedia)', W('Sierpi%C5%84ski_triangle')], ['Sierpiński Sieve (Wolfram MathWorld)', 'https://mathworld.wolfram.com/SierpinskiSieve.html']] },
  'hit:life': { src: [['Conway\'s Game of Life (Wikipedia)', W('Conway%27s_Game_of_Life')], ['Glider (Wikipedia)', W('Glider_(Conway%27s_Game_of_Life)')]] },
  'hit:pong': { src: [['Pong (Wikipedia)', W('Pong')], ['Triangle wave (Wikipedia)', W('Triangle_wave')]] },
  'hit:mandelbrot': { src: [['Mandelbrot set (Wikipedia)', W('Mandelbrot_set')], ['Mandelbrot Set (Wolfram MathWorld)', 'https://mathworld.wolfram.com/MandelbrotSet.html']] },
  'hit:starfield': { src: [['3D projection (Wikipedia)', W('3D_projection')], ['Demoscene (Wikipedia)', W('Demoscene')]] },
  'hit:maze': { src: [['10 PRINT (official book site)', 'https://10print.org/'], ['Generative art (Wikipedia)', W('Generative_art')]] },
  'hit:rule30': { src: [['Rule 30 (Wikipedia)', W('Rule_30')], ['Rule 30 (Wolfram MathWorld)', 'https://mathworld.wolfram.com/Rule30.html']] },
  'hit:scroller': { src: [['Sine wave (Wikipedia)', W('Sine_wave')], ['Demoscene (Wikipedia)', W('Demoscene')]] },
  'hit:plasma': { src: [['Plasma effect (Wikipedia)', W('Plasma_effect')], ['Demoscene (Wikipedia)', W('Demoscene')]] },
  'hit:torus': { src: [['Donut math: how donut.c works, by Andy Sloane', 'https://www.a1k0n.net/2011/07/20/donut-math.html'], ['Torus (Wikipedia)', W('Torus')]] },
};

/** All source links, for the link checker and tests. */
export const allSources = () => Object.entries(DEEP).flatMap(([k, d]) => d.src.map(([label, url]) => ({ stop: k, label, url })));
