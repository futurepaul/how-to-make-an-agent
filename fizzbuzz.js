#!/usr/bin/env node

function fizzBuzz(n = 100) {
  for (let i = 1; i <= n; i++) {
    const fizz = i % 3 === 0;
    const buzz = i % 5 === 0;
    if (fizz && buzz) {
      console.log('FizzBuzz');
    } else if (fizz) {
      console.log('Fizz');
    } else if (buzz) {
      console.log('Buzz');
    } else {
      console.log(i);
    }
  }
}

// If run directly, you can pass an optional upper limit, e.g. `node fizzbuzz.js 200`
if (typeof require !== 'undefined' && require.main === module) {
  const arg = parseInt(process.argv[2], 10);
  fizzBuzz(Number.isFinite(arg) ? arg : 100);
}

module.exports = fizzBuzz;
