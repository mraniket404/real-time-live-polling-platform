const fs = require('node:fs');
const path = require('node:path');

const reportPath = path.resolve(
  __dirname,
  '../load-tests/results/large-analytics-benchmark.json',
);

const report = JSON.parse(
  fs.readFileSync(reportPath, 'utf8'),
);

function analyzeNode(node, depth = 0) {
  const indent = '  '.repeat(depth);

  const nodeType = node['Node Type'];

  const relation =
    node['Relation Name'] || '';

  const index =
    node['Index Name'] || '';

  const actualRows =
    node['Actual Rows'] || 0;

  const estimatedRows =
    node['Plan Rows'] || 0;

  const loops =
    node['Actual Loops'] || 0;

  const time =
    node['Actual Total Time'] || 0;

  const totalTime = time * loops;

  console.log(
    `${indent}${nodeType}` +
    `${relation ? ` | Table: ${relation}` : ''}` +
    `${index ? ` | Index: ${index}` : ''}`,
  );

  console.log(
    `${indent}  Actual Rows: ${actualRows}` +
    ` | Estimated Rows: ${estimatedRows}` +
    ` | Loops: ${loops}`,
  );

  console.log(
    `${indent}  Inclusive Time: ` +
    `${totalTime.toFixed(3)} ms`,
  );

  if (node['Filter']) {
    console.log(
      `${indent}  Filter: ${node['Filter']}`,
    );
  }

  if (node['Index Cond']) {
    console.log(
      `${indent}  Index Condition: ` +
      node['Index Cond'],
    );
  }

  if (node['Rows Removed by Filter']) {
    console.log(
      `${indent}  Rows Removed: ` +
      node['Rows Removed by Filter'],
    );
  }

  if (node['Sort Method']) {
    console.log(
      `${indent}  Sort Method: ` +
      node['Sort Method'],
    );

    console.log(
      `${indent}  Sort Space: ` +
      `${node['Sort Space Used']} KB`,
    );
  }

  if (node['Hash Batches']) {
    console.log(
      `${indent}  Hash Batches: ` +
      node['Hash Batches'],
    );
  }

  if (node['Temp Written Blocks']) {
    console.log(
      `${indent}  Temp Written Blocks: ` +
      node['Temp Written Blocks'],
    );
  }

  for (const child of node.Plans || []) {
    analyzeNode(child, depth + 1);
  }
}

const targetQueries = [
  'Session Analytics Summary',
  'Filtered Rating Analytics',
  'Session Poll Analytics',
];

for (const result of report.results) {
  if (!targetQueries.includes(result.query)) {
    continue;
  }

  console.log('\n====================================');
  console.log(result.query);
  console.log('====================================');

  console.log(
    `Average: ${result.execution.averageMs} ms`,
  );

  console.log(
    `P95: ${result.execution.p95Ms} ms`,
  );

  console.log('\nEXECUTION PLAN:\n');

  analyzeNode(result.explainPlan.Plan);
}

console.log('\nPLAN ANALYSIS COMPLETED');