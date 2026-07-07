import React from 'react';
import TestRenderer from 'react-test-renderer';
import DistributionChart from './src/components/DistributionChart.jsx';

// Create a large mock properties array
const properties = Array.from({ length: 50000 }, (_, i) => ({
  id: i,
  area_m2: 50 + (i % 150),
  price: 1000000 + (i * 100),
  zone: `Zone ${i % 5}`,
  opportunity_score: 50 + (i % 350),
  title: `Property ${i}`,
}));

console.log('Starting benchmark...');

// Initial render
const startInitial = performance.now();
const root = TestRenderer.create(<DistributionChart properties={properties} />);
const endInitial = performance.now();
console.log(`Initial render took ${endInitial - startInitial} ms`);

// Re-renders (this is what we are optimizing)
const ITERATIONS = 20;
const startUpdates = performance.now();

for (let i = 0; i < ITERATIONS; i++) {
  // Update with the exact same properties reference
  root.update(<DistributionChart properties={properties} />);
}

const endUpdates = performance.now();
console.log(`Re-rendering ${ITERATIONS} times took ${endUpdates - startUpdates} ms`);
console.log(`Average re-render time: ${(endUpdates - startUpdates) / ITERATIONS} ms`);
