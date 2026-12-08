// The Perfmon's floating panel and its meter. A page imports this folder the
// first time its Perfmon opens (`await import(...)`), so the page's first
// load doesn't include it.
export {
    createPerformanceMeter, type PerformanceMeter, type PerformanceMeterOptions, PerfmonFloatView, type PerfmonFloatViewBindings,
} from './perfmon-float-view';
