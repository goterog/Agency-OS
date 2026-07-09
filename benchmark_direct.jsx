import React from 'react';
import DistributionChart from './src/components/DistributionChart.jsx';

const properties = Array.from({ length: 50000 }, (_, i) => ({
  id: i,
  area_m2: 50 + (i % 150),
  price: 1000000 + (i * 100),
  zone: `Zone ${i % 5}`,
  opportunity_score: 50 + (i % 350),
  title: `Property ${i}`,
}));

console.log('Starting direct benchmark...');

const ITERATIONS = 100;
const startUpdates = performance.now();

for (let i = 0; i < ITERATIONS; i++) {
  // Call the function directly to test the render cycle cost (without React DOM)
  DistributionChart({ properties });
}

const endUpdates = performance.now();
console.log(`Direct execution ${ITERATIONS} times took ${endUpdates - startUpdates} ms`);
console.log(`Average execution time: ${(endUpdates - startUpdates) / ITERATIONS} ms`);
