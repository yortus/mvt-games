// Registers how Pixi draws every kind of display object that an artwork may
// use. Pixi's renderer reads the list only as it starts. The build puts what
// one artwork alone uses, such as a mesh, in that artwork's file, which loads
// long after that. The renderer then fails to draw it. The dev server loads
// all of Pixi at once, so it never shows this problem.
import 'pixi.js/graphics';
import 'pixi.js/mesh';
import 'pixi.js/particle-container';
import 'pixi.js/sprite-nine-slice';
import 'pixi.js/sprite-tiling';
import 'pixi.js/text';
import 'pixi.js/text-bitmap';
import 'pixi.js/text-html';
