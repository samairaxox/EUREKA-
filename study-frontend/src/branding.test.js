import fs from 'fs';
import path from 'path';

const publicDir = path.resolve(__dirname, '../public');
const read = name => fs.readFileSync(path.join(publicDir, name));
const pngSize = name => {
  const data = read(name);
  expect(data.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  return [data.readUInt32BE(16), data.readUInt32BE(20)];
};

test('EUREKA metadata points to the production social image', () => {
  const html = read('index.html').toString();
  expect(html).toContain('<title>EUREKA! — AI Study Companion</title>');
  expect(html).not.toMatch(/React App|create-react-app|Web site created using/i);
  expect(html).toContain('https://eureka-pearl.vercel.app/og-eureka.png');
  expect(html).toContain('summary_large_image');
  expect(pngSize('og-eureka.png')).toEqual([1200, 630]);
});

test('install and touch icons are present at their advertised sizes', () => {
  const manifest = JSON.parse(read('manifest.json'));
  expect(manifest.short_name).toBe('EUREKA!');
  for (const icon of manifest.icons) expect(fs.existsSync(path.join(publicDir, icon.src))).toBe(true);
  expect(pngSize('logo192.png')).toEqual([192, 192]);
  expect(pngSize('logo512.png')).toEqual([512, 512]);
  expect(pngSize('apple-touch-icon.png')).toEqual([180, 180]);
  expect(read('favicon.ico').readUInt16LE(2)).toBe(1);
});
