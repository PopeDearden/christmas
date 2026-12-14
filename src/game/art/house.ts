// House art entry points used by Game.tsx. Ground and overlay live in their
// own modules; drawSolid dispatches each solid to its sprite by `art` id.
import type { Solid } from "../houseMap";
import { box, now, px, type Ctx } from "./draw";
import { drawTree } from "./decor";
import * as F from "./furniture";
import { drawStairsDown } from "../upstairs";
import * as B from "../basement";
import {
  drawDeck, drawDeckStairs, drawFenceLine, drawHotTub, drawSmoker, drawPatioChair, drawPatioTable, drawGardenBed, drawGoal, drawHouseRoof, drawRailing, drawShed,
} from "../yard";
import { drawClosets, drawDiagWall, drawFrontDoor, drawGarageDoor, drawGlassDoor, drawWall } from "./walls";

export { drawGround } from "./tiles";
export { drawOverlay } from "./decor";

type Drawer = (ctx: Ctx, s: Solid, t: number) => void;

const SPRITES: Record<string, Drawer> = {
  frontDoor: drawFrontDoor,
  garageDoor: drawGarageDoor,
  glassDoor: drawGlassDoor,
  closets: (c, s) => drawClosets(c, s),
  diagWall: (c, s) => drawDiagWall(c, s, false),
  pantryDoor: (c, s) => drawDiagWall(c, s, true),
  hidden: () => {},
  stairsDown: (c, s) => drawStairsDown(c, s),
  baseStairs: (c, s) => B.drawBaseStairs(c, s),
  baseCounter: (c, s) => B.drawBaseCounter(c, s),
  granite: (c, s) => B.drawGranite(c, s),
  piano: (c, s) => B.drawPiano(c, s),
  pianoBench: (c, s) => B.drawPianoBench(c, s),
  bigChair: (c, s) => B.drawBigChair(c, s),
  treadmill: (c, s) => B.drawTreadmill(c, s),
  weights: (c, s) => B.drawWeights(c, s),
  boxes: (c, s) => B.drawBoxes(c, s),
  waterHeater: (c, s) => B.drawWaterHeater(c, s),
  furnace: (c, s) => B.drawFurnace(c, s),
  pantryShelf: (c, s) => B.drawPantryShelf(c, s),
  utilSink: (c, s) => B.drawUtilSink(c, s),
  washerUp: (c, s) => B.drawWasherUp(c, s),
  houseRoof: (c, s) => drawHouseRoof(c, s),
  deck: (c, s) => drawDeck(c, s),
  deckStairs: (c, s) => drawDeckStairs(c, s),
  hotTub: drawHotTub,
  smoker: drawSmoker,
  patioTable: (c, s) => drawPatioTable(c, s),
  patioChairN: (c, s) => drawPatioChair(c, s, "N"),
  patioChairS: (c, s) => drawPatioChair(c, s, "S"),
  patioChairE: (c, s) => drawPatioChair(c, s, "E"),
  patioChairW: (c, s) => drawPatioChair(c, s, "W"),
  railing: (c, s) => drawRailing(c, s),
  fenceLine: (c, s) => drawFenceLine(c, s),
  shed: (c, s) => drawShed(c, s),
  goal: (c, s) => drawGoal(c, s),
  gardenBed: (c, s) => drawGardenBed(c, s),
  bedW: (c, s) => F.bed(c, s, "W"),
  couchBackGrey: F.couchBackGrey,
  couchFrontGrey: F.couchFrontGrey,
  couchSideGrey: F.couchSideGrey,
  couchSideGreyLeft: F.couchSideGreyLeft,
  washer: F.washer,
  vanity2: (c, s) => F.vanity(c, s, true),
  mirror: F.mirror,
  clothesRack: F.clothesRack,
  car: F.car,
  tubAlcove: F.tubAlcove,
  tubOval: F.tubOval,
  shower: F.shower,
  closetE: (c, s) => drawClosets(c, s, "E", false),
  closetW: (c, s) => drawClosets(c, s, "W", false),
  closetN: (c, s) => drawClosets(c, s, "N", false),
  bedE: (c, s) => F.bed(c, s, "E"),
  tree: drawTree,
  fireplace: F.fireplace,
  sideboard: F.sideboard,
  couchBack: (c, s) => F.couchBack(c, s),
  couchSide: (c, s) => F.couchSide(c, s),
  swivel: F.swivel,
  plant: F.plant,
  table: F.table,
  chairN: (c, s) => F.chair(c, s, "S"),
  chairS: (c, s) => F.chair(c, s, "N"),
  chairW: (c, s) => F.chair(c, s, "E"),
  chairE: (c, s) => F.chair(c, s, "W"),
  sinkCounter: F.sinkCounter,
  longCounter: F.longCounter,
  island: F.island,
  fridge: F.fridge,
  ovenTower: F.ovenTower,
  stairs: F.stairs,
  bookshelf: F.bookshelf,
  desk: F.desk,
  officeChair: F.officeChair,
  vanity: (c, s) => F.vanity(c, s),
  toilet: (c, s) => F.toilet(c, s),
  toiletN: (c, s) => F.toilet(c, s, "N"),
  toiletW: (c, s) => F.toilet(c, s, "W"),
};

/** One wall/door/furniture piece. Called in y-order (front edge = s.y + s.h). */
export function drawSolid(ctx: CanvasRenderingContext2D, s: Solid) {
  const sprite = s.art ? SPRITES[s.art] : undefined;
  if (sprite) return sprite(ctx, s, now());
  if (s.kind === "wall") return drawWall(ctx, s);
  const x = px(s.x), y = px(s.y);
  box(ctx, x, y, px(s.x + s.w) - x, px(s.y + s.h) - y, px(s.height), s.color, s.color);
}
