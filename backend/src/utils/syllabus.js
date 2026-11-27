// Curated GATE CSE syllabus used to initialise a new user's tracker.
// Each entry: [topic, [subtopics...]]
export const SUBJECTS = [
  'Engineering Mathematics',
  'Discrete Mathematics',
  'Digital Logic',
  'Computer Organization and Architecture',
  'Programming and Data Structures',
  'Algorithms',
  'Theory of Computation',
  'Compiler Design',
  'Operating Systems',
  'Databases',
  'Computer Networks',
  'General Aptitude',
];

export const SYLLABUS = {
  'Engineering Mathematics': [
    ['Linear Algebra', ['Matrices', 'Determinants', 'Eigenvalues and eigenvectors', 'System of linear equations', 'Rank and nullity', 'Vector spaces']],
    ['Calculus', ['Limit and continuity', 'Differentiation', 'Maxima and minima', 'Integrals', 'Taylor series', 'Multiple integrals']],
    ['Probability and Statistics', ['Probability', 'Random variables', 'Probability distributions', 'Mean, variance, moments', 'Bayes theorem', 'Correlation and regression']],
    ['Numerical Methods', ['Numerical solutions of equations', 'Interpolation', 'Numerical integration', 'Numerical differentiation']],
    ['Complex Numbers', ['Complex algebra', 'De Moivre theorem', 'Roots of unity']],
  ],
  'Discrete Mathematics': [
    ['Propositional Logic', ['Propositions and connectives', 'Truth tables', 'Tautology and satisfiability', 'Predicates and quantifiers', 'Rules of inference']],
    ['Set Theory', ['Sets and operations', 'Power set', 'Cartesian product', 'Multisets', 'Principle of inclusion-exclusion']],
    ['Relations and Functions', ['Properties of relations', 'Equivalence relations', 'Partial orders', 'Functions and composition']],
    ['Combinatorics', ['Permutations and combinations', 'Pigeonhole principle', 'Binomial theorem', 'Generating functions', 'Recurrence relations']],
    ['Graph Theory', ['Graph basics', 'Connectivity', 'Euler and Hamiltonian graphs', 'Planar graphs', 'Graph colouring', 'Trees']],
    ['Group Theory', ['Groups and subgroups', 'Cyclic groups', 'Permutation groups', 'Homomorphism']],
  ],
  'Digital Logic': [
    ['Boolean Algebra', ['Boolean operations', 'Laws and theorems', 'Simplification using K-map', 'SOP and POS forms']],
    ['Combinational Circuits', ['Logic gates', 'Half and full adders', 'Multiplexers', 'Decoders and encoders', 'Comparators', 'PLA and PAL']],
    ['Sequential Circuits', ['Flip-flops', 'Latches', 'Counters', 'Shift registers', 'Finite state machines']],
    ['Number Systems', ['Binary, octal, hex', 'BCD and Excess-3', '2s complement arithmetic', 'Floating point representation', 'Error detecting codes']],
  ],
  'Computer Organization and Architecture': [
    ['Machine Instructions', ['Instruction formats', 'Addressing modes', 'Instruction types', 'RISC and CISC']],
    ['Arithmetic Unit', ['Addition and subtraction', 'Multiplication and division', 'Floating point operations', 'ALU design']],
    ['Memory Hierarchy', ['Cache memory', 'Cache mapping techniques', 'Virtual memory', 'Paging and segmentation', 'TLB', 'Main memory']],
    ['Pipelining', ['Pipeline stages', 'Hazards', 'Superscalar', 'Instruction level parallelism']],
    ['I/O Organization', ['I/O interfaces', 'DMA', 'Interrupts', 'Bus architecture']],
    ['Parallel Processing', ['Flynn classification', 'Multiprocessors', 'Vector processors']],
  ],
  'Programming and Data Structures': [
    ['Programming Fundamentals', ['Data types and operators', 'Control structures', 'Functions and recursion', 'Arrays and strings', 'Pointers', 'Structures']],
    ['Object Oriented Programming', ['Classes and objects', 'Inheritance', 'Polymorphism', 'Virtual functions', 'Templates']],
    ['Stacks and Queues', ['Stack operations', 'Queue operations', 'Deque and priority queue', 'Applications']],
    ['Linked Lists', ['Singly linked list', 'Doubly linked list', 'Circular list']],
    ['Trees', ['Binary trees', 'Traversals', 'BST', 'AVL trees', 'B and B+ trees', 'Heap trees']],
    ['Graphs', ['Representation', 'BFS and DFS', 'Shortest paths', 'Topological sort']],
    ['Hashing', ['Hash functions', 'Collision resolution', 'Hash table performance']],
    ['Sorting and Searching', ['Insertion, bubble, selection sort', 'Merge and quick sort', 'Heap sort', 'Binary search']],
  ],
  'Algorithms': [
    ['Algorithm Analysis', ['Asymptotic notation', 'Recurrence solving', 'Master theorem', 'Amortized analysis']],
    ['Design Techniques', ['Greedy method', 'Divide and conquer', 'Dynamic programming', 'Backtracking', 'Branch and bound']],
    ['Graph Algorithms', ['BFS and DFS', 'Shortest path algorithms', 'Minimum spanning tree', 'Union-find', 'Maximum flow', 'Topological sorting']],
    ['Sorting and Selection', ['Comparison sorts', 'Lower bounds', 'Radix and counting sort', 'Order statistics']],
    ['String Algorithms', ['Pattern matching', 'KMP algorithm', 'Tries']],
    ['NP Completeness', ['P, NP, NP-complete', 'Reductions', 'Cook-Levin theorem']],
  ],
  'Theory of Computation': [
    ['Automata Theory', ['DFA', 'NFA', 'Regular expressions', 'Regular languages', 'Pumping lemma', 'Closure properties']],
    ['Context Free Languages', ['CFG', 'Parsing', 'Pushdown automata', 'CFL properties', 'Pumping lemma for CFL']],
    ['Turing Machines', ['TM basics', 'Computability', 'Halting problem', 'Recursively enumerable languages']],
    ['Undecidability', ['Decidable problems', 'Rice theorem', 'Post correspondence problem']],
    ['Complexity Classes', ['P and NP', 'NP-completeness', 'PSPACE']],
  ],
  'Compiler Design': [
    ['Lexical Analysis', ['Lexical analyzer', 'Regular expressions', 'Finite automata', 'Lex tool']],
    ['Syntax Analysis', ['Context free grammar', 'Parsing techniques', 'LL and LR parsers', 'Yacc tool', 'Error recovery']],
    ['Semantic Analysis', ['Attribute grammar', 'Symbol table', 'Type checking']],
    ['Intermediate Code', ['Three address code', 'Control flow graphs', 'Optimization techniques']],
    ['Code Generation', ['Target code', 'Register allocation', 'Peephole optimization']],
    ['Runtime Environment', ['Storage allocation', 'Parameter passing', 'Activation records']],
  ],
  'Operating Systems': [
    ['OS Basics', ['System calls', 'Processes and threads', 'OS structures', 'Interrupts']],
    ['Process Management', ['Process states', 'Context switching', 'Scheduling algorithms', 'IPC', 'Deadlock handling', 'Banker algorithm']],
    ['Memory Management', ['Contiguous allocation', 'Paging', 'Segmentation', 'Virtual memory', 'Page replacement algorithms', 'Thrashing']],
    ['File Systems', ['File organization', 'Access methods', 'Directory structures', 'Disk scheduling', 'File allocation']],
    ['I/O Systems', ['I/O hardware', 'Device drivers', 'Buffering and spooling']],
    ['Concurrency', ['Critical section', 'Semaphores', 'Monitors', 'Peterson solution', 'Race conditions']],
  ],
  'Databases': [
    ['Database Basics', ['DBMS architecture', 'Data models', 'Three schema architecture', 'ER model', 'Relational model']],
    ['Relational Algebra and SQL', ['Relational algebra', 'SQL queries', 'Joins', 'Aggregates and grouping', 'Views', 'Triggers']],
    ['Normalization', ['Functional dependencies', '1NF to BCNF', 'Multivalued dependencies', '4NF']],
    ['Transactions', ['ACID properties', 'Schedules', 'Concurrency control', 'Deadlocks', 'Recovery techniques', 'Log based recovery']],
    ['Indexing', ['B+ tree index', 'Hash index', 'Query processing', 'Query optimization']],
    ['Distributed Databases', ['Fragmentation', 'Replication', 'CAP theorem']],
  ],
  'Computer Networks': [
    ['Network Fundamentals', ['Network types', 'Topology', 'OSI and TCP/IP models', 'Bandwidth and delay']],
    ['Physical Layer', ['Signals and encoding', 'Transmission media', 'Multiplexing', 'Modulation']],
    ['Data Link Layer', ['Framing', 'Error control', 'Flow control', 'CRC', 'Sliding window', 'LAN technologies', 'Ethernet']],
    ['Network Layer', ['IP addressing', 'IPv4 and IPv6', 'Routing algorithms', 'Distance vector and link state', 'Subnetting', 'CIDR', 'NAT']],
    ['Transport Layer', ['TCP and UDP', 'Congestion control', 'Flow control', 'Three way handshake', 'Sockets']],
    ['Application Layer', ['DNS', 'HTTP', 'SMTP and POP', 'FTP', 'DHCP', 'SNMP']],
    ['Network Security', ['Cryptography basics', 'Firewalls', 'Symmetric and asymmetric encryption']],
  ],
  'General Aptitude': [
    ['Verbal Ability', ['Grammar', 'Vocabulary', 'Sentence correction', 'Reading comprehension', 'Fill in the blanks', 'Logical ordering']],
    ['Numerical Ability', ['Number system', 'Percentage', 'Ratio and proportion', 'Time speed and distance', 'Time and work', 'Profit and loss', 'Averages', 'Simple and compound interest']],
    ['Reasoning', ['Puzzles', 'Logical reasoning', 'Data interpretation', 'Series and patterns']],
    ['Data Interpretation', ['Tables', 'Bar graphs', 'Pie charts', 'Line graphs', 'Caselets']],
  ],
};

export function buildSyllabusRecords(userId) {
  const records = [];
  for (const [subject, topics] of Object.entries(SYLLABUS)) {
    for (const [topic, subtopics] of topics) {
      if (!subtopics.length) {
        records.push({ user: userId, subject, topic, subtopic: 'General' });
      } else {
        for (const subtopic of subtopics) {
          records.push({ user: userId, subject, topic, subtopic });
        }
      }
    }
  }
  return records;
}
