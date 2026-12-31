import { pixiTest } from 'v-snap/pixi';
import { MAX_DOTS } from '../../models';
import { TimesTablesView } from '../times-tables-view';

pixiTest('the two times table', () => TimesTablesView({ model: { table: 2, dotCount: 240 }, width: 240, height: 240 }));
pixiTest('between two tables, with the most dots', () => TimesTablesView({ model: { table: 6.5, dotCount: MAX_DOTS }, width: 240, height: 240 }));
