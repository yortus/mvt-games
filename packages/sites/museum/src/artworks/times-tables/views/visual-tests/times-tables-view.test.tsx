import { canvasTest } from 'v-snap';
import { MAX_DOTS } from '../../models';
import { TimesTablesView } from '../times-tables-view';

canvasTest('the two times table', () => TimesTablesView({ model: { table: 2, dotCount: 240 }, width: 240, height: 240 }));
canvasTest('between two tables, with the most dots', () => TimesTablesView({ model: { table: 6.5, dotCount: MAX_DOTS }, width: 240, height: 240 }));
