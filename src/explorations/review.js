import {board, dotPatterns, uniqueIndices} from './grid.js';
import {equivalences,trapezoids} from './geoboard.js';
import {rollPaths} from './solids.js';
import {circleRegions} from './lab.js';

const dotRule={
  values:['product','sum'],
  question:'첫 행과 첫 열을 제외한 칸은 두 눈금을 곱하나요, 더하나요?',
  revisions:['안쪽 칸의 값은 행 번호와 열 번호의 곱입니다.','안쪽 칸의 값은 행 번호와 열 번호의 합입니다.']
};
const sameShape={
  values:equivalences,
  question:'위치가 달라도 옮기거나 돌리거나 뒤집어서 포개지면 같은 답인가요?',
  revisions:['같은 네 못을 선택했을 때만 한 가지로 셉니다.','평행이동한 도형을 한 가지로 셉니다.',
    '평행이동과 90도 단위 회전을 허용합니다.','평행이동과 90도 단위 회전, 뒤집기를 허용합니다.']
};
const diagonal={
  values:[false,true],question:'대각선 위쪽으로 넘어갈 수 있나요?',
  revisions:['최단 경로를 모두 허용합니다.','위로 간 횟수가 오른쪽으로 간 횟수를 넘을 수 없습니다.']
};
const dieUnit={
  values:['path','top','orientation'],question:'길, 도착한 윗면, 주사위 전체 방향 중 무엇을 세나요?',
  revisions:['이동 순서를 셉니다.','서로 다른 윗면을 셉니다.','서로 다른 전체 방향을 셉니다.']
};
const circleLayout={
  values:['regular','general'],question:'점을 같은 간격으로 놓나요, 내부에서 세 선분이 한 점에 만나지 않게 놓나요?',
  revisions:['원 위의 점은 같은 간격으로 놓습니다.','원 안에서 세 선분이 한 점에 만나지 않도록 놓습니다.']
};
const reading=(choice,v)=>choice.revisions[choice.values.indexOf(v)];

export const explorationDomains={
  'grid-dots':{
    required:['size','target'],choices:{rule:dotRule},optional:['requireDrawings'],
    skills:['행과 열 읽기','목표 수 만들기'],
    prepare:({size,target,requireDrawings=false})=>{
      if (typeof requireDrawings!=='boolean') throw new TypeError('그림 필수 여부를 확인해 주세요.');
      return ({rule})=>{
        const patterns=dotPatterns({size,target,rule});
        return {answers:[patterns.length],patterns,wording:
          '첫 행과 첫 열은 1부터 차례로 셉니다. '+reading(dotRule,rule)+
          ' 한 칸에 점 하나만 허용하며 점을 찍은 칸들의 값을 더합니다.'};
      };
    }
  },
  'geoboard-trapezoids':{
    required:['size'],choices:{equivalence:sameShape},skills:['평행한 변','도형 겹치기'],
    prepare:({size})=>({equivalence})=>{
      const classes=trapezoids({size,equivalence});
      return {answers:[classes.length], sample:classes.slice(0,2),
        wording:'볼록사각형에서 마주 보는 변이 정확히 한 쌍만 평행합니다. '+reading(sameShape,equivalence)};
    }
  },
  'die-paths':{
    required:['n'],choices:{catalan:diagonal,unit:dieUnit},skills:['격자 경로 세기','정육면체 굴리기'],
    prepare:({n})=>{
      const cache=new Map();
      return ({catalan,unit})=>{
        if (!cache.has(catalan)) cache.set(catalan,rollPaths({n,catalan}));
        const {paths,tops,orientations}=cache.get(catalan);
        const counts={path:paths.length,top:tops.length,orientation:orientations};
        return {answers:[counts[unit]],counts,wording:reading(diagonal,catalan)+' '+reading(dieUnit,unit)};
      };
    }
  },
  'circle-regions':{
    required:['n'],choices:{layout:circleLayout},skills:['교점 찾기','영역 나누기'],
    prepare:({n})=>({layout})=>{
      const counts=circleRegions(n,layout);
      return {answers:[counts.regions],counts,wording:reading(circleLayout,layout)};
    }
  }
};

// A missing drawing is not a duplicate. Reject malformed coordinates before scoring.
export function compareDrawings(problem,answer,report) {
  if (report.mode!=='single'||!report.interpretations.length || !answer ||
      Object.keys(answer).some(k=>k!=='drawings') ||
      !Array.isArray(answer.drawings)||!answer.drawings.length) return null;
  const grid=board('cell',problem.given.size);
  const asKey=dots=>uniqueIndices(grid,dots).join(',');
  let entries;
  try {entries=answer.drawings.map(asKey);}
  catch(error) {
    if (error instanceof TypeError || error instanceof RangeError) return null;
    throw error;
  }
  return report.interpretations.map(({patterns})=>{
    const groups=new Map(patterns.map(d=>[asKey(d),d]));
    const missing=new Map(groups), duplicate=[], unexpected=[];
    entries.forEach((entry,i)=>{
      if (!groups.has(entry)) unexpected.push(i);
      else if (!missing.delete(entry)) duplicate.push(i);
    });
    return {missing:[...missing.values()],duplicate,unexpected};
  });
}
