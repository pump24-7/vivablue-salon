// Exercise the actual query-string consumer used by Expo Router, through the
// same Jest/Babel ESM transform needed by Metro (not a mocked decoder).
const queryString=require('query-string');

describe('Expo Router query compatibility',()=>{
 test('preserves Spanish, spaces, repeated values and reserved characters',()=>{
  const value={service:'Corte y color',stylist:'José',note:'a+b & c/d',modifier:['extra','consulta']};
  expect(queryString.parse(queryString.stringify(value))).toEqual(value);
 });
 test('decodes callback values without decoding them twice',()=>{
  expect(queryString.parse('code=a%2Bb%2Fc&state=%252F%252B')).toEqual({code:'a+b/c',state:'%2F%2B'});
 });
 test('malformed encoded bytes do not prevent valid fields from decoding',()=>{
  expect(queryString.parse('name=Jos%C3%A9&bad=%FF%41&literal=%G1')).toEqual({name:'José',bad:'%FFA',literal:'%G1'});
 });
});
