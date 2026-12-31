// The test page's side of v-snap: the public functions, which src/index.ts
// exports, and those that only the Pixi and three.js support use.

export { type CanvasImage, readCanvas } from './canvas-drawing';
export type { CanvasTestDefinition, DrawnImage } from './canvas-test-definition';
export {
    type CanvasTest, type CanvasTestDeclarer, type CanvasTestExtras, type CanvasTestForms, canvasTest, type CaseArgs, type CasePose, createCanvasTest, createConfiguredTest,
    type WithModifiers,
} from './canvas-test';
export { canvasFilmstrip, createConfiguredFilmstrip, type Filmstrip, type FilmstripFunction, type FilmstripOptions } from './filmstrip';
export type { FilmstripMoment } from './frame-queue';
export type { Pose } from './pose';
export { shaderCompiler } from './shader-compiler';
export type { VitestTestOptions } from './test-options';
export { defineVsnapConfig, type ViewSettings, type VsnapConfig } from './vsnap-config';
