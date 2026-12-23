// Gerado por gerar_formas.py a partir do Pokémon Showdown (pokedex.json, learnsets.json) e do PokéAPI (id das formas).
// Não editar à mão. As formas regionais são espécies próprias, com o id da forma no PokéAPI (o mesmo das imagens).
import type { LinhaPokedex } from './pokedex'

/** [linha da Pokédex com o id da forma, número da Pokédex da espécie base, região da forma] */
export const FORMAS_DADOS: [LinhaPokedex, number, string][] = [
  [[10091, "Rattata de Alola", 'Sombrio/Normal', 30, 56, 35, 25, 35, 72, 1], 19, 'Alola'],
  [[10092, "Raticate de Alola", 'Sombrio/Normal', 75, 71, 70, 40, 80, 77, 2], 20, 'Alola'],
  [[10100, "Raichu de Alola", 'Elétrico/Psíquico', 60, 85, 50, 95, 85, 110, 2], 26, 'Alola'],
  [[10101, "Sandshrew de Alola", 'Gelo/Aço', 50, 75, 90, 10, 35, 40, 1], 27, 'Alola'],
  [[10102, "Sandslash de Alola", 'Gelo/Aço', 75, 100, 120, 25, 65, 65, 2], 28, 'Alola'],
  [[10103, "Vulpix de Alola", 'Gelo', 38, 41, 40, 50, 65, 65, 1], 37, 'Alola'],
  [[10104, "Ninetales de Alola", 'Gelo/Fada', 73, 67, 75, 81, 100, 109, 2], 38, 'Alola'],
  [[10105, "Diglett de Alola", 'Terra/Aço', 10, 55, 30, 35, 45, 90, 1], 50, 'Alola'],
  [[10106, "Dugtrio de Alola", 'Terra/Aço', 35, 100, 60, 50, 70, 110, 2], 51, 'Alola'],
  [[10107, "Meowth de Alola", 'Sombrio', 40, 35, 35, 50, 40, 90, 1], 52, 'Alola'],
  [[10161, "Meowth de Galar", 'Aço', 50, 65, 55, 40, 40, 40, 1], 52, 'Galar'],
  [[10108, "Persian de Alola", 'Sombrio', 65, 60, 60, 75, 65, 115, 2], 53, 'Alola'],
  [[10229, "Growlithe de Hisui", 'Fogo/Pedra', 60, 75, 45, 65, 50, 55, 1], 58, 'Hisui'],
  [[10230, "Arcanine de Hisui", 'Fogo/Pedra', 95, 115, 80, 95, 80, 90, 3], 59, 'Hisui'],
  [[10109, "Geodude de Alola", 'Pedra/Elétrico', 40, 80, 100, 30, 30, 20, 1], 74, 'Alola'],
  [[10110, "Graveler de Alola", 'Pedra/Elétrico', 55, 95, 115, 45, 45, 35, 2], 75, 'Alola'],
  [[10111, "Golem de Alola", 'Pedra/Elétrico', 80, 120, 130, 55, 65, 45, 2], 76, 'Alola'],
  [[10162, "Ponyta de Galar", 'Psíquico', 50, 85, 55, 65, 65, 90, 1], 77, 'Galar'],
  [[10163, "Rapidash de Galar", 'Psíquico/Fada', 65, 100, 70, 80, 80, 105, 2], 78, 'Galar'],
  [[10164, "Slowpoke de Galar", 'Psíquico', 90, 65, 65, 40, 40, 15, 1], 79, 'Galar'],
  [[10165, "Slowbro de Galar", 'Veneno/Psíquico', 95, 100, 95, 100, 70, 30, 2], 80, 'Galar'],
  [[10166, "Farfetch’d de Galar", 'Lutador', 52, 95, 55, 58, 62, 55, 1], 83, 'Galar'],
  [[10112, "Grimer de Alola", 'Veneno/Sombrio', 80, 80, 50, 40, 50, 25, 1], 88, 'Alola'],
  [[10113, "Muk de Alola", 'Veneno/Sombrio', 105, 105, 75, 65, 100, 50, 2], 89, 'Alola'],
  [[10231, "Voltorb de Hisui", 'Elétrico/Planta', 40, 30, 50, 55, 55, 100, 1], 100, 'Hisui'],
  [[10232, "Electrode de Hisui", 'Elétrico/Planta', 60, 50, 70, 80, 80, 150, 2], 101, 'Hisui'],
  [[10114, "Exeggutor de Alola", 'Planta/Dragão', 95, 105, 85, 125, 75, 45, 3], 103, 'Alola'],
  [[10115, "Marowak de Alola", 'Fogo/Fantasma', 60, 80, 110, 50, 80, 45, 2], 105, 'Alola'],
  [[10167, "Weezing de Galar", 'Veneno/Fada', 65, 90, 120, 85, 70, 60, 2], 110, 'Galar'],
  [[10168, "Mr. Mime de Galar", 'Gelo/Psíquico', 50, 65, 65, 90, 90, 100, 2], 122, 'Galar'],
  [[10250, "Tauros de Paldea (Combate)", 'Lutador', 75, 110, 105, 30, 70, 100, 2], 128, 'Paldea'],
  [[10251, "Tauros de Paldea (Chamas)", 'Lutador/Fogo', 75, 110, 105, 30, 70, 100, 2], 128, 'Paldea'],
  [[10252, "Tauros de Paldea (Água)", 'Lutador/Água', 75, 110, 105, 30, 70, 100, 2], 128, 'Paldea'],
  [[10169, "Articuno de Galar", 'Psíquico/Voador', 90, 85, 85, 125, 100, 95, 3, 1], 144, 'Galar'],
  [[10170, "Zapdos de Galar", 'Lutador/Voador', 90, 125, 90, 85, 90, 100, 3, 1], 145, 'Galar'],
  [[10171, "Moltres de Galar", 'Sombrio/Voador', 90, 85, 90, 100, 125, 90, 3, 1], 146, 'Galar'],
  [[10233, "Typhlosion de Hisui", 'Fogo/Fantasma', 73, 84, 78, 119, 85, 95, 3], 157, 'Hisui'],
  [[10253, "Wooper de Paldea", 'Veneno/Terra', 55, 45, 45, 25, 25, 15, 1], 194, 'Paldea'],
  [[10172, "Slowking de Galar", 'Veneno/Psíquico', 95, 65, 80, 110, 110, 30, 2], 199, 'Galar'],
  [[10234, "Qwilfish de Hisui", 'Sombrio/Veneno', 65, 95, 85, 55, 55, 85, 2], 211, 'Hisui'],
  [[10235, "Sneasel de Hisui", 'Lutador/Veneno', 55, 95, 55, 35, 75, 115, 1], 215, 'Hisui'],
  [[10173, "Corsola de Galar", 'Fantasma', 60, 55, 100, 65, 100, 30, 2], 222, 'Galar'],
  [[10174, "Zigzagoon de Galar", 'Sombrio/Normal', 38, 30, 41, 30, 41, 60, 1], 263, 'Galar'],
  [[10175, "Linoone de Galar", 'Sombrio/Normal', 78, 70, 61, 50, 61, 100, 2], 264, 'Galar'],
  [[10236, "Samurott de Hisui", 'Água/Sombrio', 90, 108, 80, 100, 65, 85, 3], 503, 'Hisui'],
  [[10237, "Lilligant de Hisui", 'Planta/Lutador', 70, 105, 75, 50, 75, 105, 2], 549, 'Hisui'],
  [[10247, "Basculin de Hisui", 'Água', 70, 92, 65, 80, 55, 98, 2], 550, 'Hisui'],
  [[10176, "Darumaka de Galar", 'Gelo', 70, 90, 45, 15, 45, 50, 1], 554, 'Galar'],
  [[10177, "Darmanitan de Galar", 'Gelo', 105, 140, 55, 30, 55, 95, 2], 555, 'Galar'],
  [[10179, "Yamask de Galar", 'Terra/Fantasma', 38, 55, 85, 30, 65, 30, 1], 562, 'Galar'],
  [[10238, "Zorua de Hisui", 'Normal/Fantasma', 35, 60, 40, 85, 40, 70, 1], 570, 'Hisui'],
  [[10239, "Zoroark de Hisui", 'Normal/Fantasma', 55, 100, 60, 125, 60, 110, 2], 571, 'Hisui'],
  [[10180, "Stunfisk de Galar", 'Terra/Aço', 109, 81, 99, 66, 84, 32, 2], 618, 'Galar'],
  [[10240, "Braviary de Hisui", 'Psíquico/Voador', 110, 83, 70, 112, 70, 65, 2], 628, 'Hisui'],
  [[10241, "Sliggoo de Hisui", 'Aço/Dragão', 58, 75, 83, 83, 113, 40, 2], 705, 'Hisui'],
  [[10242, "Goodra de Hisui", 'Aço/Dragão', 80, 100, 100, 110, 150, 60, 3], 706, 'Hisui'],
  [[10243, "Avalugg de Hisui", 'Gelo/Pedra', 95, 127, 184, 34, 36, 38, 2], 713, 'Hisui'],
  [[10244, "Decidueye de Hisui", 'Planta/Lutador', 88, 112, 80, 95, 95, 60, 3], 724, 'Hisui'],
]

/** Golpes de cada forma, no formato de APRENDIZADO_DADOS. */
export const FORMAS_APRENDIZADO: Record<number, string> = {
  10091: '1.hx,1.i0,4.dl,7.6j,10.1e,13.di,16.8k,19.t,22.3b,25.he,28.hi,31.40,34.55|1j,3h,46,55,5e,79,8p,8x,96,d3,dt,e2,f8,f9,fx,fz,g5,hd,hf,hi,i5,if,ix,je,jf,kh',
  10092: '1.6j,1.dl,1.ey,1.hs,1.hx,1.i0,10.1e,13.di,16.8k,19.t,24.3b,29.he,34.hi,39.40,44.55|1j,23,3h,46,55,5e,74,79,8i,8p,8x,96,9e,d3,dt,e2,e9,f8,f9,fx,fz,g0,g5,h1,hd,hf,hi,hs,i5,if,ij,ix,je,jf,jj,kh',
  10100: '1.a,1.2f,1.3v,1.46,1.4z,1.5m,1.7f,1.96,1.9v,1.bh,1.bq,1.ce,1.d6,1.dl,1.ge,1.ho,1.i0,1.ik,1.iq,1.ir,5.il|a,d,1n,1x,2a,2d,2e,2f,3r,4j,4w,4x,4z,52,54,55,56,5a,5e,5i,6b,6i,6k,74,79,84,8i,9e,9v,bh,cf,d3,d6,d8,d9,df,dt,dz,e2,e6,fp,fx,h4,hd,hl,hq,i2,ic,if,ik,il,ip,ir,j0,jd,jn,k3',
  10101: '1.3m,1.f0,3.b2,6.cs,9.ej,12.6u,15.du,18.ao,21.hq,24.6v,27.94,30.fv,33.95,36.7n,39.hs,42.g8,45.1j|7,f,12,1j,1n,1x,24,3e,3r,40,4u,55,56,5e,68,6b,6k,7n,8p,8s,8u,8w,8x,94,95,9e,9q,9z,ao,cj,d3,e2,ed,eg,f9,fx,g8,gt,gv,hd,hi,hq,hs,i2,ic,if,ij,j6,ke',
  10102: '1.1j,1.3m,1.6u,1.6v,1.7n,1.8v,1.8w,1.94,1.95,1.an,1.ao,1.b2,1.cs,1.du,1.ej,1.f0,1.fv,1.g8,1.hq,1.hs|7,a,f,12,1j,1n,1x,24,3e,3r,40,4n,4u,55,56,5e,5k,68,6b,6i,6k,74,7n,8i,8p,8s,8u,8w,8x,94,95,9e,9q,9z,ao,cj,d3,e2,ed,eg,f9,fx,g8,gj,gt,gv,hd,hi,hq,hs,i2,ic,if,ij,j6,ke',
  10103: '1.cs,1.i0,4.3t,8.8t,12.go,16.8x,20.2v,24.z,28.5c,32.8p,36.8y,40.b2,44.10,48.6q,52.1j|a,17,1j,1n,2f,2h,2v,3h,3j,3r,3u,40,4j,54,56,5e,5i,6p,84,85,8p,8w,8x,8y,b5,bh,c1,cf,d3,dd,dt,e2,e9,fx,g8,go,h4,hd,hq,i2,ic,jx,kh',
  10104: '1.z,1.10,1.1j,1.2v,1.3j,1.3t,1.5c,1.6q,1.8p,1.8t,1.8x,1.8y,1.b2,1.bh,1.cs,1.go,1.i0|a,12,17,1j,1n,2a,2f,2h,2v,3h,3j,3r,3u,40,4j,54,56,5e,5i,6p,74,84,85,8i,8p,8w,8x,8y,b5,bh,c1,cf,d3,dd,df,dt,e2,e9,fx,g8,go,h4,hd,hq,i2,ic,j6,jx,kh',
  10105: '1.ao,1.es,4.7f,8.u,12.bd,16.24,20.he,24.95,28.eu,32.3r,36.4t,40.4u,44.61|a,1n,24,2f,3r,4t,4u,56,5e,68,6p,84,94,95,ao,ap,bc,bd,d3,e2,e6,eb,ed,eg,eu,ev,ey,ez,f9,fx,fz,g1,gt,gv,h1,h3,hd,hf,hs,i2,ic,if',
  10106: '1.u,1.7f,1.ao,1.bn,1.es,1.ev,1.j2,12.bd,16.24,20.he,24.95,30.eu,36.3r,42.4t,48.4u,54.61|a,1n,24,2f,3e,3r,40,4t,4u,55,56,5e,68,6p,74,84,8i,94,95,ao,ap,bc,bd,d3,e2,e6,eb,ed,eg,eu,ev,ey,ez,f9,fx,fz,g0,g1,gt,gv,h1,h3,hd,hf,hs,i2,ic,if,ij,je',
  10107: '1.5h,1.7f,4.5m,8.f0,12.c5,16.1e,20.i5,24.t,29.6v,32.f1,36.bn,40.bh,44.cf|7,a,f,1n,2f,2h,2v,3e,3h,3r,40,55,56,5e,5i,6p,7l,84,8n,8x,9e,9i,ao,bh,cf,ct,d3,dd,dt,e2,f4,f8,f9,fx,g5,go,hd,hf,hq,i2,i5,ic,if,ij,ik,il,ir,j0,jf',
  10161: '1.5h,1.7f,4.89,8.f0,12.c5,16.ao,20.i5,24.hm,29.6v,32.f1,36.fv,40.ap,44.ii|7,f,1n,1x,2f,3b,3e,3h,3r,40,55,56,5e,5i,5k,68,6b,6p,7l,7n,84,8n,94,95,9e,9i,ao,ap,at,bh,cf,d3,dt,e2,f4,f8,f9,fx,go,gt,gv,hd,hf,hs,i2,i5,ic,if,ij,ik,il,j0,jf,ke',
  10108: '1.5h,1.5m,1.7f,1.ct,1.dk,1.f0,1.hr,12.c5,16.1e,20.i5,24.t,31.6v,36.f1,42.bn,48.bh,54.cf|7,a,f,1n,28,2f,2h,2v,3e,3h,3r,40,55,56,5e,5i,6p,74,7l,84,8i,8n,8x,9e,9i,ao,bh,cf,ct,d3,dd,dt,e2,e9,f4,f8,f9,fq,fx,g1,g5,go,hd,hf,hq,i2,i5,ic,if,ij,ik,il,ir,j0,jf',
  10229: '1.53,1.9s,4.8d,8.1e,12.66,16.84,24.5u,28.e3,32.3b,36.i2,40.65,44.e9,48.ed,52.e6,56.67|a,1n,2o,3b,3r,40,56,5e,5t,5u,5y,64,65,67,82,84,by,c0,ct,d3,d7,e2,e6,e9,eb,ed,eg,eu,ey,ez,fx,g1,g2,gt,h3,hd,hf,i2,ib,ic,io,k3,k4',
  10230: '1.a,1.1e,1.3b,1.53,1.5d,1.5u,1.66,1.67,1.84,1.8d,1.9s,1.e3,1.e6,1.e9,1.ed,1.ef,1.i2,5.65,64.ds|7,a,1n,24,2o,3b,3r,40,4g,56,5e,5t,5u,5y,64,65,67,74,81,82,84,8i,8n,95,by,c0,ct,d3,d7,e2,e6,e9,eb,ed,eg,eu,ey,ez,fx,g1,g2,g5,gb,gt,h3,hd,hf,i2,ib,ic,if,io,k3,k4',
  10109: '1.3m,1.hx,4.2d,6.ec,10.ej,12.ge,16.ef,18.g1,22.ip,24.f7,28.gt,30.eb,34.3v,36.5b,40.40,42.h3|1n,1x,24,2d,2e,3e,3r,40,4t,4u,52,56,5e,5t,5x,65,6b,6k,7n,87,94,bc,bd,d3,e2,eb,ed,eg,eu,fx,g1,gt,h3,hd,hf,hh,i2,ic,ik,il,ip,ir,jn,k3',
  10110: '1.2d,1.3m,1.ec,1.hx,10.ej,12.ge,16.ef,18.g1,22.ip,24.f7,30.gt,34.eb,40.3v,44.5b,50.40,54.h3|1n,1x,24,2d,2e,3e,3r,40,4t,4u,4x,52,56,5e,5t,5x,65,6b,6i,6k,7n,7r,87,94,at,bc,bd,d3,e2,eb,ed,eg,eu,ey,fx,g1,gt,h1,h3,hd,hf,hh,i2,ic,ik,il,ip,ir,jn,k3',
  10111: '1.2d,1.3m,1.83,1.ec,1.hx,12.ge,16.ef,18.g1,22.ip,24.f7,30.gt,34.eb,40.3v,44.5b,50.40,54.h3|1m,1n,1x,24,2d,2e,3e,3r,40,4t,4u,4x,52,56,5e,5t,5x,65,6b,6i,6k,74,7n,7r,83,8i,94,95,ar,at,bc,bd,d3,e2,e9,eb,ed,eg,eu,ey,fx,g1,gt,h1,h3,hd,hf,hh,i2,ic,ik,il,ip,ir,jn,k3',
  10162: '1.7f,1.hx,5.i0,10.2w,15.5g,20.a,25.d4,30.h0,35.7z,41.i2,45.3j,50.d6,55.7y|a,1n,2a,2f,3j,56,5a,5e,6y,87,8y,96,9z,cf,d3,d6,e2,fx,h4,hd,hq,k3,kh',
  10163: '1.2w,1.7f,1.aj,1.db,1.dl,1.hx,1.i0,15.5g,20.a,25.d4,30.h0,35.7z,43.i2,49.3j,56.d6,63.7y|a,17,1n,2a,2f,3j,4n,56,5a,5e,6y,74,87,8i,8y,96,9z,b5,cf,d3,d6,d9,e2,fx,g2,h4,hd,hq,hs,ij,j5,k3,kh',
  10164: '1.3e,1.hx,3.7f,6.2,9.kf,12.2w,15.3t,18.js,21.7t,24.kh,27.f,30.hl,33.ft,36.d6,39.dd,42.dt,45.7z|f,12,1j,1n,24,2a,2h,3e,3r,4u,56,5a,5e,5t,65,6p,79,84,8g,8p,8x,8y,9v,9w,bc,d3,d4,d6,d9,dd,df,dt,e2,f8,fp,fx,g8,h4,hd,hf,hl,hq,i2,ic,ir,j3,j5,jp,js,jx,jy,kh',
  10165: '1.2,1.3e,1.7f,1.hx,1.k7,9.kf,12.2w,15.3t,18.js,21.7t,24.kh,27.f,30.hl,33.ft,36.d6,39.dd,42.dt,45.7z|4,f,12,1j,1m,1n,1x,24,2a,2h,3e,3r,40,4k,4u,56,5a,5e,5t,65,6b,6i,6p,74,79,7l,7s,84,8g,8i,8p,8q,8s,8x,8y,94,9v,9w,at,bb,bc,bh,cj,ct,d3,d4,d6,d9,dd,df,dt,e2,eb,eu,ey,f8,fp,fx,fz,g0,g1,g8,h4,hd,hf,hl,hq,i2,ic,ir,ix,j3,j5,jj,jp,js,jx,jy,kh',
  10166: '1.c6,1.es,5.9s,10.6u,15.ee,20.1z,25.3p,30.9e,35.3n,40.1x,45.hs,50.fu,55.9n,60.5s,65.1v|1n,1v,1x,2o,4q,56,5e,84,cj,d3,e2,fx,gc,hd,hf,hs,ij',
  10112: '1.ci,1.cr,4.7q,7.1e,12.3t,15.4,18.ch,21.az,26.ix,29.9e,32.3b,37.f1,40.7l,43.3,46.1a,48.am|4,1n,1x,3b,3e,3h,3r,4k,56,5e,5t,5x,65,6b,73,74,7l,84,85,8i,8s,8y,9e,at,bc,bd,c1,cj,d3,dt,e2,ed,eg,eu,ey,f8,fx,fz,g0,g5,go,h3,hd,hf,hq,i2,i5,ic,if,ik,il,ip,ix,jj,kh',
  10113: '1.1e,1.7q,1.ci,1.cr,12.3t,15.4,18.ch,21.az,26.ix,29.9e,32.3b,37.f1,40.7l,46.3,52.1a,57.am|4,1n,1x,3b,3e,3h,3r,4k,56,5e,5t,5x,65,6b,6i,6k,73,74,7l,7s,84,85,8i,8s,8y,9e,9i,at,bc,bd,c1,cj,d3,dt,e2,ed,eg,eu,ey,f8,fx,fz,g0,g5,go,h3,hd,hf,hq,i2,i5,ic,if,ik,il,ip,ix,jj,kh',
  10231: '1.2d,1.hx,4.iq,6.hb,9.26,11.ej,13.f1,16.2e,20.hq,22.4z,26.f7,29.57,34.3v,34.f4,41.5b,46.7n,50.7c|a,26,2d,2e,40,4x,4z,52,56,57,5e,6p,73,79,7b,7c,7n,9o,d3,dt,dz,e2,f4,fx,gb,hd,hq,i2,i5,ic,if,ik,il,ir,jn,k3',
  10232: '1.2d,1.hx,4.iq,6.hb,9.26,11.ej,13.f1,16.2e,20.hq,22.4z,26.f7,29.57,34.3v,34.f4,41.5b,46.7n,50.7c|a,26,2d,2e,3e,40,4x,4z,52,56,57,5e,6p,73,74,79,7b,7c,7n,8i,9o,d3,dt,dz,e2,ey,f4,fx,gb,hd,hh,hq,i2,i5,ic,if,ik,il,ir,jn,k3',
  10114: '1.0,1.26,1.2w,1.4f,1.5c,1.73,1.7g,1.8o,1.9o,1.9r,1.ai,1.df,1.dz,1.f4,1.gb,1.hu,1.je,1.k9,1.kb|1n,1w,1x,24,26,2a,3e,40,47,4a,4g,4i,4u,56,57,5e,65,73,74,79,7b,7c,7e,84,8i,8y,95,9e,9o,9v,9z,a7,by,d3,d4,d6,d8,d9,dd,df,dz,e2,f4,fp,fx,fz,gb,h1,h4,hd,hf,hs,i2,ic,if,j0,j3,j5,je,kh',
  10115: '1.40,1.5k,1.5y,1.6j,1.7f,1.7t,1.bd,1.e3,1.i0,12.66,16.85,20.6b,24.h1,31.1r,36.k4,42.55,48.1q,54.ii,60.67|7,1j,1n,1x,24,28,3h,3r,46,4t,4u,55,56,5e,5k,5t,5x,5y,64,65,67,6b,6i,6k,74,82,85,8i,8p,8x,8y,94,95,96,9e,9z,al,by,c1,co,d3,dt,e2,ed,eg,eu,ez,f8,fx,g1,go,gt,h1,h3,hd,hf,hq,hs,if,ij,ik,il,ip,ix,je,k4',
  10167: '1.r,1.3n,1.41,1.7s,1.82,1.ci,1.g3,1.g4,1.hx,12.2n,16.t,20.fy,24.5g,28.f7,32.fz,38.ix,44.1a,50.5b,56.am,62.3o,68.b5|4,1n,3e,3h,3j,40,56,5e,5t,65,74,7l,7n,7s,82,8i,b4,b5,c0,c1,cf,d3,d4,dt,e2,ey,f8,fx,fz,g0,go,hd,hf,i2,i5,ic,if,ik,il,ix,iy,jj,k4',
  10168: '1.17,1.2z,1.3j,1.54,1.8t,1.9v,1.aw,1.b5,1.cr,1.d3,1.du,1.dy,1.dz,1.ei,1.eq,12.2w,16.e,20.8x,24.43,28.d4,32.8o,36.b0,40.he,44.6q,48.d6,52.i9|12,17,1j,1n,1x,2a,2f,3j,4k,54,56,57,5a,5e,6b,6i,6p,6y,74,79,84,8i,8p,8s,8w,8x,94,9v,al,at,b5,bh,d3,d6,d9,df,dt,dz,e2,f8,fp,fx,gb,h1,h4,hd,hf,i5,if,ik,il,ir,j3,j5,j6,je,kh',
  10250: '1.hx,1.i0,5.ka,10.43,15.t,20.7t,25.ey,30.kh,35.dr,40.e2,45.hm,50.ii,55.40,60.2o|1m,1n,23,24,2o,3e,3r,40,4n,4u,55,56,5e,74,87,8i,95,9i,by,d3,dt,e2,e6,ed,eg,eu,ey,fx,g2,h1,h3,hd,hf,hl,i2,ic,if,ij,j0,k3,kh',
  10251: '1.hx,1.i0,5.ka,10.43,15.64,20.7t,25.ey,30.kh,35.dr,40.e2,45.hm,50.ii,55.67,60.2o|1m,1n,23,24,2o,3e,3r,40,4n,4u,55,56,5e,5t,5y,64,65,67,74,87,8i,95,9i,by,c0,d3,dt,e2,e6,ed,eg,eu,ey,fx,g2,h1,h3,hd,hf,i2,ib,ic,if,j0,k3,k4,kh',
  10252: '1.hx,1.i0,5.ka,10.43,15.k,20.7t,25.ey,30.kh,35.dr,40.e2,45.hm,50.ii,55.jw,60.2o|1m,1n,23,24,2h,2o,3e,3r,40,4n,4u,55,56,5e,74,87,8g,8i,95,9i,9w,by,d3,dt,e2,e6,ed,eg,eu,ey,fx,g2,h1,h3,hd,hl,i2,ic,if,j0,js,jy,k3,kh',
  10169: '1.7m,5.2w,10.dz,15.8o,20.a,25.h,30.i1,35.db,40.dx,50.4l,55.8e,60.46,65.6y,70.j5|a,b,c,1v,2a,4q,56,5a,5e,6g,6y,74,84,8e,8i,8n,8y,9v,d3,d4,d6,d8,df,dt,dz,e2,ey,f8,fp,fx,g8,h4,hd,hf,hq,i1,i2,ic,j3,j5,jf',
  10170: '1.6j,1.c6,5.ee,10.9v,15.cg,20.a,25.h,30.1x,35.4m,40.dm,50.23,55.34,60.3p,65.2o,70.e6|5,7,a,1v,1x,23,2o,2p,40,4q,55,56,5e,6g,74,84,8e,8i,9e,9v,9z,a0,d3,dt,e2,e6,eu,ey,fx,h1,hd,hf,hq,i1,i2,i5,ic,ij,j0,jf',
  10171: '1.7m,1.9s,5.c4,10.eq,15.k5,20.a,25.h,30.he,35.c,40.9,50.bh,55.8e,60.56,65.am,70.fs|5,7,a,c,1v,3h,4q,56,5e,6g,6p,74,84,85,8e,8i,8n,8y,9i,bh,c1,d3,dt,e2,eu,ey,f8,fx,g5,go,hd,hf,hq,i1,i2,i5,ic,if,jf',
  10233: '1.40,1.53,1.59,1.7n,1.9s,1.g4,1.hx,13.dl,20.66,24.3m,31.hq,35.64,43.9l,48.65,56.90,61.ej,74.c0|7,1g,1n,1x,24,28,2a,2v,3e,3r,40,4u,55,56,5e,5t,5u,5w,5x,5y,64,65,67,6i,6k,74,7n,82,85,8i,95,9z,bm,c0,cf,co,d3,e2,e6,e9,ed,f8,f9,fx,gb,go,h1,hd,hf,hq,i2,ib,ic,ip,k3,k4,kh',
  10253: '1.bc,1.i0,4.hx,8.cm,12.iy,16.fu,21.kf,24.cj,28.g0,32.f,36.ix,40.4u|4,f,1m,1n,24,2h,3e,3r,40,4t,4u,56,5e,7l,7s,84,8g,9w,9z,bc,bd,cj,cm,d3,dt,e2,ed,eg,eu,fx,fz,g0,gj,gt,h1,h3,hd,hl,i2,ic,ix,iy,j0,jj,jp,js',
  10172: '1.2,1.2i,1.3e,1.6y,1.7f,1.bh,1.ct,1.hm,1.hx,1.ix,1.jp,9.kf,12.2w,15.3t,18.js,21.7t,24.kh,27.f,30.hl,33.ft,36.d6,39.dd,42.dt,45.7z|4,f,12,1j,1n,1x,24,2a,2h,3e,3r,4k,4u,56,5a,5e,5t,5x,65,6b,6i,6p,6y,74,79,7l,84,85,8g,8i,8p,8x,8y,94,9v,9w,a0,at,bb,bc,bh,cj,ct,d3,d4,d6,d8,d9,dd,df,dt,e2,ey,f8,fp,fx,fz,g0,g5,g8,h1,h4,hd,hf,hl,hq,i2,i5,ic,ip,ir,ix,iy,j3,j5,jj,jp,js,jx,jy,kh',
  10234: '1.cl,1.hx,4.7q,8.1e,12.5o,16.az,20.gj,24.1y,28.16,32.cc,36.iy,40.gp,40.gz,44.ix,48.3b,52.6,56.3o|4,a,1j,2h,3b,3e,3h,40,56,5e,74,7l,7n,7s,85,8g,8p,8x,9i,9w,bc,c1,cj,cm,d3,dt,e2,e6,ex,ey,f8,fx,fz,gj,go,hd,hl,hq,hs,i2,i5,ic,ij,ix,iy,jj,jp,js',
  10235: '1.9s,1.ee,1.f0,6.i5,12.dl,18.ao,24.cj,30.1x,36.89,42.fv,48.a,54.f1,60.2o|4,7,a,1x,23,2a,2o,2p,3r,56,5e,5k,6b,6i,6k,74,79,7l,9i,9z,a0,ao,bh,cj,cm,d3,dt,e2,e6,f8,f9,fx,fz,g0,go,hd,hf,hq,hs,i2,i5,ic,if,ij,ix,iy,j0,jg,jj,ke',
  10173: '1.7q,1.hx,5.u,10.3t,15.go,20.h,25.85,30.3e,35.h7,40.ct,45.bm,50.7h,55.b0|f,1j,1n,24,2a,3r,4t,4u,56,5e,73,85,8g,8p,8w,8x,94,9v,9w,ar,ct,d3,d6,dt,dz,e2,eb,ed,eg,eu,ew,f8,fx,gt,h1,h3,hd,hf,hl,ij,jy,k4',
  10174: '1.9s,1.hx,3.es,6.9t,9.g5,12.7t,15.14,18.cc,21.e2,24.i2,27.ey,30.34,33.i5,36.40|1j,1n,3r,56,5e,5i,6b,79,7l,84,8n,8p,8x,96,9i,bc,d3,dt,e2,ey,f4,f8,fx,g5,hd,hf,hl,hq,i5,if,ik,il,ir,j3,jy',
  10175: '1.14,1.9s,1.9t,1.bn,1.cc,1.es,1.hr,1.hx,9.g5,12.7t,15.89,18.6v,23.e2,28.i2,33.ey,38.34,43.i5,48.40|1j,1m,1n,3r,56,5e,5i,6b,74,79,7l,84,8i,8n,8p,8x,96,9i,bc,d3,dt,e2,ey,f4,f8,f9,fx,g5,h1,hd,hf,hl,hq,i5,if,ij,ik,il,ir,j3,jy',
  10236: '1.aj,1.fv,1.he,1.hx,1.i0,1.jq,13.6j,18.dw,21.6u,25.js,29.7,34.k,39.54,46.n,51.e3,58.hs,63.8g|7,c,12,1j,1n,1x,24,2h,3h,3r,4n,54,56,5e,5k,6b,6c,74,79,84,8f,8g,8i,8p,8x,9e,9i,9w,d3,dt,e2,ey,fx,g2,g5,g8,hd,hl,hq,hs,i2,i5,ic,if,ij,jd,jg,jp,jr,js,jy,ke',
  10237: '1.0,1.9,1.3n,1.57,1.58,1.73,1.7g,1.84,1.9n,1.9o,1.9r,1.a7,1.ai,1.ak,1.c8,1.fw,1.gc,1.hb,1.hf,1.hu,1.i9,5.13|5,7,c,1x,26,2f,2o,2p,54,56,57,5e,73,74,79,7b,7c,84,8e,8i,8u,9o,9z,a0,a7,at,c8,cj,cn,d3,dd,dt,e2,f4,fx,gb,gc,hd,hf,hs,i2,ic,j0,j6,jd,jg,jx',
  10247: '1.i0,1.jq,4.hx,8.62,12.k,16.1e,20.ey,24.7t,28.g9,32.3b,36.i2,40.je,44.jw,48.ii,52.40,56.7w|a,1j,2h,3b,40,55,56,5e,6c,8g,8p,8q,8x,9w,bb,bc,d3,d7,dt,e2,ex,ey,fx,g8,hd,hl,hq,i2,ic,je,jp,js,jy,kh',
  10176: '1.cs,1.hx,4.i5,8.1e,12.12,16.ka,20.8q,24.7t,28.8s,32.je,36.1b,40.1j,44.ii,48.hj|12,1j,1x,3r,54,56,5e,5t,5u,5x,5y,65,67,6b,79,7n,82,8p,8q,8s,al,c0,d3,e2,ed,eg,fx,gb,hd,hf,i5,if,je,jf,k4,kh',
  10177: '1.1e,1.8v,1.cs,1.hx,1.i5,12.12,16.ka,20.8q,24.7t,28.8s,32.je,38.1b,44.1j,50.ii,56.hj|12,1j,1m,1n,1x,23,24,28,3r,4u,54,56,5e,5t,5u,5x,5y,65,67,6b,6i,74,79,7n,82,8i,8p,8q,8s,94,95,9i,al,c0,d3,d6,e2,e6,ed,eg,fx,gb,h3,hd,hf,i5,if,je,jf,k4,kh',
  10179: '1.u,1.d3,4.7s,8.bm,12.3t,16.1z,20.38,24.85,28.ah,32.fu,36.3e,40.f8,44.4u,48.7i,48.cu,52.3o|2a,3h,4t,4u,56,57,5e,5i,85,8y,94,bh,co,d3,d6,dt,e2,ed,eg,eu,f8,fp,fx,hd,if,iy,j3,j5,k4,kh',
  10238: '1.9s,1.f0,4.iw,8.89,12.fc,16.3e,20.i5,24.9e,28.go,32.a,36.f8,44.bh,48.6p|a,28,2a,2v,3e,3h,3r,56,5e,5i,6b,6k,6p,74,85,8i,8x,8y,9e,9i,bh,bm,c1,ca,d3,dd,dt,e2,e9,f8,f9,fq,fx,fz,g5,g8,go,hd,hq,i2,i5,ic,if,j3,jf,k4',
  10239: '1.89,1.9s,1.f0,1.f9,1.iw,1.jf,12.fc,16.3e,20.i5,24.9e,28.go,34.a,40.f8,52.bh,58.6p|7,a,1n,1x,28,2a,2v,3b,3e,3h,3r,56,5e,5i,65,6b,6i,6k,6p,74,79,84,85,8i,8n,8x,8y,9e,9i,9z,a0,bh,bm,c1,ca,co,d3,d6,dd,dt,e2,e9,ey,f8,f9,fq,fx,fz,g5,g8,go,hd,hq,hs,i2,i5,ic,if,ij,j3,jf,k4',
  10180: '1.ao,1.bd,1.hx,1.jq,5.56,10.bc,15.e5,20.ap,25.he,30.94,35.1t,40.bb,50.62,55.61|24,3b,3r,4t,4u,56,5e,68,6p,8q,94,9i,bb,bc,d3,dt,e2,ed,eg,eu,ew,fx,fz,g0,gt,gv,h1,h3,hd,hl,ir,je',
  10240: '1.89,1.9s,1.c6,1.fs,1.hj,1.k5,18.i1,24.ey,30.7,36.fv,42.jz,48.3c,57.c,64.3n,72.ii,80.8e|5,7,a,b,c,1n,1v,23,2a,2o,2v,3j,40,4q,56,5a,5e,5l,6g,6y,74,82,84,8e,8i,8n,8x,ao,bm,d3,d4,d6,d8,d9,dd,df,dt,e2,e6,ed,eg,ey,f8,f9,fx,g5,h4,hd,hf,hq,i1,i2,ic,jf,jg,kh',
  10241: '1.0,1.3,1.49,1.hx,1.jq,15.d3,20.62,25.js,30.dt,35.4g,43.3e,49.95,56.bb|4,1j,1n,2f,2h,3e,47,4g,56,5e,68,7n,83,8p,8u,95,bb,bc,by,d3,dt,e2,ed,eg,eu,fq,fx,fz,g0,gv,hd,hf,i2,ic,ik,il,js',
  10242: '1.0,1.4,1.49,1.5m,1.96,1.hx,1.i6,1.jq,15.d3,20.62,25.js,30.dt,35.4g,43.3e,49.1n,49.95,58.bb,67.83|4,1j,1m,1n,1w,24,2f,2h,3e,47,4a,4b,4g,4i,4u,56,5e,5t,5x,65,68,74,7n,83,8g,8i,8p,8u,95,9e,9i,bb,bc,by,d3,dt,e2,ed,eg,eu,ey,fq,fx,fz,g0,gv,h1,hd,hf,hl,i2,ic,ik,il,ip,js,jx',
  10243: '1.7q,1.cs,1.du,1.ed,1.hx,1.k1,9.3e,12.8x,15.d3,18.12,21.1e,24.8q,27.94,30.dx,33.3b,36.i2,41.1j,46.40,51.h3|12,1j,1m,1n,24,2h,3b,3e,3r,40,4u,56,5e,74,7n,7r,83,87,8i,8p,8q,8u,8w,8x,94,95,ar,d3,dt,e2,eb,ed,eg,eu,ey,fx,g8,gt,h1,h3,hd,i2,ic',
  10244: '1.7f,1.9m,1.9o,1.hx,1.jf,9.c6,12.fc,15.dv,20.hu,25.cg,30.23,37.he,44.9n,51.5l,58.1v|7,b,c,x,17,1v,1x,23,26,2o,2p,2v,4q,56,57,5e,5k,5l,6i,6k,6r,73,74,79,7a,7b,7c,7s,84,8i,9e,9o,9v,9z,a0,a7,bh,bm,d3,dt,e2,e6,eg,ey,f4,f9,fx,g1,gb,hd,hf,hq,hs,i1,i2,i5,ic,j0,jd,jf',
}

/** Evoluções das formas, no formato de EVOLUCOES_DADOS. */
export const FORMAS_EVOLUCOES: [number, number, number | string][] = [
  [10091, 10092, 20],  // Rattata-Alola → Raticate-Alola
  [10101, 10102, 'i:pedraGelo'],  // Sandshrew-Alola → Sandslash-Alola
  [10103, 10104, 'i:pedraGelo'],  // Vulpix-Alola → Ninetales-Alola
  [10105, 10106, 26],  // Diglett-Alola → Dugtrio-Alola
  [10107, 10108, 'Amizade alta'],  // Meowth-Alola → Persian-Alola
  [10229, 10230, 'i:pedraFogo'],  // Growlithe-Hisui → Arcanine-Hisui
  [10109, 10110, 25],  // Geodude-Alola → Graveler-Alola
  [10110, 10111, 'Troca'],  // Graveler-Alola → Golem-Alola
  [10162, 10163, 40],  // Ponyta-Galar → Rapidash-Galar
  [10164, 10165, 'Usar Galarica Cuff'],  // Slowpoke-Galar → Slowbro-Galar
  [10112, 10113, 38],  // Grimer-Alola → Muk-Alola
  [10231, 10232, 'i:pedraFolha'],  // Voltorb-Hisui → Electrode-Hisui
  [10164, 10172, 'Usar Galarica Wreath'],  // Slowpoke-Galar → Slowking-Galar
  [10174, 10175, 20],  // Zigzagoon-Galar → Linoone-Galar
  [10176, 10177, 'i:pedraGelo'],  // Darumaka-Galar → Darmanitan-Galar
  [10238, 10239, 30],  // Zorua-Hisui → Zoroark-Hisui
  [10241, 10242, 50],  // Sliggoo-Hisui → Goodra-Hisui
  [10175, 862, 35],  // Linoone-Galar → Obstagoon
  [10161, 863, 28],  // Meowth-Galar → Perrserker
  [10173, 864, 38],  // Corsola-Galar → Cursola
  [10166, 865, 'Condição especial'],  // Farfetch’d-Galar → Sirfetch’d
  [10168, 866, 42],  // Mr. Mime-Galar → Mr. Rime
  [10179, 867, 'Condição especial'],  // Yamask-Galar → Runerigus
  [10247, 902, 'Condição especial'],  // Basculin-White-Striped → Basculegion
  [10235, 903, 'Usar Razor Claw'],  // Sneasel-Hisui → Sneasler
  [10234, 904, 'Condição especial'],  // Qwilfish-Hisui → Overqwil
  [10253, 980, 20],  // Wooper-Paldea → Clodsire
]

/** Evoluções da espécie base que só a forma regional faz: saem da lista geral. */
export const EVOLUCOES_SO_DA_FORMA: [number, number][] = [
  [264, 862],  // Obstagoon
  [52, 863],  // Perrserker
  [222, 864],  // Cursola
  [83, 865],  // Sirfetch’d
  [122, 866],  // Mr. Rime
  [562, 867],  // Runerigus
  [550, 902],  // Basculegion
  [215, 903],  // Sneasler
  [211, 904],  // Overqwil
  [194, 980],  // Clodsire
]
