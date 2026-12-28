// Partidas históricas (siglo XIX y principios del XX) con comentarios escritos para Visor Chess.
(function(){const PT=window.PT;
PT.muestra=`[Event "Paris Opera"]
[Site "Paris"]
[Date "1858.??.??"]
[Round "?"]
[White "Morphy, Paul"]
[Black "Duke of Brunswick and Count Isouard"]
[Result "1-0"]
[ECO "C41"]
[Opening "Philidor Defence"]
[Annotator "Visor Chess"]

{ A night at the Paris opera. Morphy plays against a duke and a count who may consult each other, and he shows what quick development is worth. } 1. e4 e5 2. Nf3 d6 3. d4 Bg4 $6 { Black defends the pawn by pinning the knight, but the pin does not last. } (3... exd4 4. Nxd4 Nf6 { is simpler: Black gives up the centre and develops in peace. }) 4. dxe5 Bxf3 { Forced. } (4... dxe5 5. Qxd8+ Kxd8 6. Nxe5 { and White has won a pawn. }) 5. Qxf3 dxe5 6. Bc4 Nf6 $2 { It stops the mate on f7 but misses the next move. } 7. Qb3 $1 { [%cal Gb3f7,Gb3b7] One move, two threats: the pawns on f7 and b7. } 7... Qe7 8. Nc3 { Morphy prefers to bring out another piece. } (8. Qxb7 Qb4+ { swaps the queens, and the game would last much longer. }) 8... c6 9. Bg5 b5 $2 { Black tries to push the bishop back with the king still in the centre. } 10. Nxb5 $1 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 $1 Rxd7 14. Rd1 { [%csl Rf8,Rh8] Every white piece is attacking. The black rook on h8 and the bishop on f8 have not moved yet. } 14... Qe6 15. Bxd7+ Nxd7 16. Qb8+ $3 { The queen sacrifice that made the game famous. } 16... Nxb8 17. Rd8# { The last two white pieces give mate. } 1-0

[Event "London"]
[Site "London"]
[Date "1851.06.21"]
[Round "?"]
[White "Anderssen, Adolf"]
[Black "Kieseritzky, Lionel"]
[Result "1-0"]
[ECO "C33"]
[Opening "King's Gambit"]
[Annotator "Visor Chess"]

{ Known as the Immortal Game. White gives up a bishop, both rooks and the queen, and mates with three minor pieces. } 1. e4 e5 2. f4 exf4 3. Bc4 Qh4+ 4. Kf1 b5 5. Bxb5 Nf6 6. Nf3 Qh6 7. d3 Nh5 8. Nh4 Qg5 9. Nf5 c6 10. g4 Nf6 11. Rg1 cxb5 { The first gift: a bishop. } 12. h4 Qg6 13. h5 Qg5 14. Qf3 Ng8 { The queen was nearly trapped, so the knight goes home. } 15. Bxf4 Qf6 16. Nc3 Bc5 17. Nd5 Qxb2 18. Bd6 Bxg1 19. e5 { [%csl Gd5,Gf5,Gd6] This pawn cuts the black queen off from the defence of g7. } 19... Qxa1+ 20. Ke2 Na6 21. Nxg7+ Kd8 22. Qf6+ $3 Nxf6 23. Be7# 1-0

[Event "Berlin"]
[Site "Berlin"]
[Date "1852.??.??"]
[Round "?"]
[White "Anderssen, Adolf"]
[Black "Dufresne, Jean"]
[Result "1-0"]
[ECO "C52"]
[Opening "Evans Gambit"]
[Annotator "Visor Chess"]

{ The Evergreen Game. } 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 { The Evans Gambit: a pawn in exchange for time. } 4... Bxb4 5. c3 Ba5 6. d4 exd4 7. O-O d3 8. Qb3 Qf6 9. e5 Qg6 10. Re1 Nge7 11. Ba3 b5 12. Qxb5 Rb8 13. Qa4 Bb6 14. Nbd2 Bb7 15. Ne4 Qf5 16. Bxd3 Qh5 17. Nf6+ gxf6 18. exf6 Rg8 19. Rad1 { A quiet move in the middle of the storm. } 19... Qxf3 20. Rxe7+ Nxe7 21. Qxd7+ $3 Kxd7 22. Bf5+ { [%cal Gf5d7,Gd1d7] Double check: the king has to move. } 22... Ke8 23. Bd7+ Kf8 24. Bxe7# 1-0

[Event "Vienna"]
[Site "Vienna"]
[Date "1910.??.??"]
[Round "?"]
[White "Reti, Richard"]
[Black "Tartakower, Savielly"]
[Result "1-0"]
[ECO "B15"]
[Opening "Caro-Kann Defence"]
[Annotator "Visor Chess"]

1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nf6 5. Qd3 e5 $6 { Black opens the centre too early. } 6. dxe5 Qa5+ 7. Bd2 Qxe5 8. O-O-O Nxe4 $4 { Taking the knight loses at once. } 9. Qd8+ $3 Kxd8 10. Bg5+ { [%cal Gg5d8,Gd1d8] Double check again. } 10... Kc7 (10... Ke8 11. Rd8# { is also mate. }) 11. Bd8# 1-0
`;
// Traducción al español de estos comentarios, hecha a mano.
PT.muestraEs={
"A night at the Paris opera. Morphy plays against a duke and a count who may consult each other, and he shows what quick development is worth.":"Una noche en la ópera de París. Morphy juega contra un duque y un conde que pueden consultarse entre ellos, y demuestra cuánto vale desarrollar las piezas deprisa.",
"Black defends the pawn by pinning the knight, but the pin does not last.":"Las negras defienden el peón clavando el caballo, pero la clavada dura poco.",
"is simpler: Black gives up the centre and develops in peace.":"es más sencillo: las negras ceden el centro y se desarrollan con calma.",
"Forced.":"Obligado.",
"and White has won a pawn.":"y las blancas han ganado un peón.",
"It stops the mate on f7 but misses the next move.":"Evita el mate en f7, pero no ve la jugada siguiente.",
"One move, two threats: the pawns on f7 and b7.":"Una jugada, dos amenazas: los peones de f7 y b7.",
"Morphy prefers to bring out another piece.":"Morphy prefiere sacar otra pieza.",
"swaps the queens, and the game would last much longer.":"cambia las damas, y la partida duraría mucho más.",
"Black tries to push the bishop back with the king still in the centre.":"Las negras quieren echar al alfil con su rey todavía en el centro.",
"Every white piece is attacking. The black rook on h8 and the bishop on f8 have not moved yet.":"Todas las piezas blancas atacan. La torre negra de h8 y el alfil de f8 aún no se han movido.",
"The queen sacrifice that made the game famous.":"El sacrificio de dama que hizo famosa la partida.",
"The last two white pieces give mate.":"Las dos últimas piezas blancas dan mate.",
"Known as the Immortal Game. White gives up a bishop, both rooks and the queen, and mates with three minor pieces.":"Se la conoce como la Inmortal. Las blancas entregan un alfil, las dos torres y la dama, y dan mate con tres piezas menores.",
"The first gift: a bishop.":"El primer regalo: un alfil.",
"The queen was nearly trapped, so the knight goes home.":"La dama estaba casi atrapada, así que el caballo vuelve a casa.",
"This pawn cuts the black queen off from the defence of g7.":"Este peón impide que la dama negra defienda g7.",
"The Evergreen Game.":"La Siempreviva.",
"The Evans Gambit: a pawn in exchange for time.":"El gambito Evans: un peón a cambio de tiempo.",
"A quiet move in the middle of the storm.":"Una jugada tranquila en medio de la tormenta.",
"Double check: the king has to move.":"Jaque doble: el rey tiene que moverse.",
"Black opens the centre too early.":"Las negras abren el centro demasiado pronto.",
"Taking the knight loses at once.":"Capturar el caballo pierde en el acto.",
"Double check again.":"Otra vez jaque doble.",
"is also mate.":"también es mate."};
})();
