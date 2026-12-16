// Small expression parser. Never execute an input string as JavaScript.
export function calculate(source) {
  const s = source.trim().replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-');
  if (!s || s.length > 160) throw Error('Enter an expression');
  let i = 0;
  function take(c) {
    while (/\s/.test(s[i])) i++;
    if (s[i] !== c) return false;
    i++; return true;
  }
  function factor() {
    if (take('-')) return -factor();
    if (take('+')) return factor();
    let x;
    if (take('(')) {
      x = sum();
      if (!take(')')) throw Error('Close the parentheses');
    } else {
      const m = /^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i.exec(s.slice(i));
      if (!m) throw Error('Enter a number');
      i += m[0].length; x = Number(m[0]);
    }
    if (take('%')) x /= 100;
    if (take('^')) x = Math.pow(x,factor());
    return x;
  }
  function product() {
    let x = factor();
    for (;;) {
      if (take('*')) x *= factor();
      else if (take('/')) {
        const divisor = factor();
        if (divisor === 0) throw Error('Can’t divide by zero');
        x /= divisor;
      } else return x;
    }
  }
  function sum() {
    let x = product();
    for (;;) {
      if (take('+')) x += product();
      else if (take('-')) x -= product();
      else return x;
    }
  }
  const n = sum();
  if (i !== s.length) throw Error('Check the expression');
  if (!Number.isFinite(n)) throw Error('Result out of range');
  return n;
}

export function rounded(n) {
  return Number.isFinite(n) ? String(+n.toPrecision(12)) : '';
}

export const units = {
  Length: {Metres:1,Feet:.3048,Inches:.0254,Centimetres:.01,Millimetres:.001,Kilometres:1000,Miles:1609.344,Yards:.9144},
  Mass: {Kilograms:1,Pounds:.45359237,Grams:.001,Milligrams:.000001,Ounces:.028349523125,Tonnes:1000},
  Temperature: {'Celsius (°C)':1,'Fahrenheit (°F)':5/9,'Kelvin (K)':1},
  Speed: {'km/h':1,'mph':1.609344,'m/s':3.6,Knots:1.852},
  Area: {'Square metres':1,'Square feet':.09290304,'Square kilometres':1e6,Acres:4046.8564224,Hectares:1e4,'Square miles':2589988.110336},
  Volume: {Litres:1,'US gallons':3.785411784,Millilitres:.001,'US cups':.2365882365,'US fluid ounces':.0295735295625,'Cubic metres':1000},
  Time: {Hours:3600,Minutes:60,Seconds:1,Milliseconds:.001,Days:86400,Weeks:604800},
  Data: {MB:1e6,GB:1e9,KB:1e3,TB:1e12,Bytes:1,Bits:.125,KiB:1024,MiB:1024**2,GiB:1024**3,TiB:1024**4},
};
export function convertValue(category, from, to, n) {
  if (from === to) return n;
  const map = units[category];
  const offset = category === 'Temperature' ? {'Fahrenheit (°F)':32,'Kelvin (K)':273.15} : {};
  const result = (n - (offset[from] || 0)) * map[from] / map[to] + (offset[to] || 0);
  return category === 'Temperature' && Math.abs(result)<1e-12 ? 0 : result;
}
