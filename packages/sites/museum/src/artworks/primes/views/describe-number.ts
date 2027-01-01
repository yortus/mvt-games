// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Returns a few words about a number: that it's prime, or the primes that make it when they're multiplied. */
export function describeNumber(number: number): string {
    const name = number.toLocaleString('en');
    if (number === 1) return '1 has only one divisor, so it doesn\'t count';
    const primes = findPrimeFactors(number);
    return primes.length === 1 ? `${name} is a prime` : `${name} = ${primes.join(' × ')}`;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function findPrimeFactors(number: number): number[] {
    const factors: number[] = [];
    let left = number;
    for (let divisor = 2; divisor * divisor <= left; divisor++) {
        while (left % divisor === 0) {
            factors.push(divisor);
            left /= divisor;
        }
    }
    if (left > 1) factors.push(left);
    return factors;
}
