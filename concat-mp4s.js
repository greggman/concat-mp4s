import {spawn} from 'node:child_process';
import fs from 'node:fs';
import pathToFfmpeg from 'ffmpeg-static';

function debug(...args) {
  console.log(...args);
}

function execute(cmd, args, options) {
  return new Promise((resolve, reject) => {
    debug(`${cmd} ${args.join(' ')}`);
    const proc = spawn(cmd, args, {...options || {}, shell: true, stdio: 'inherit'});
    proc.on('close', function(code) {
      const result = {exitCode: code};
      if (parseInt(code) !== 0) {
        reject(result);
      } else {
        resolve(null, result);
      }
    });
  });
}

async function main() {
  const output = process.argv.pop()
  const tempFile = 'temp.txt';
  const inputs = process.argv.slice(2);
  fs.writeFileSync(tempFile, inputs.map(v => `file '${v}'`).join('\n'));

  //ffmpeg -f concat -safe 0 -i input1.mp4 -i input2.mp4 <etc> -c copy -movflags use_metadata_tags output.mp4
  {
    const args = [
      '-f', 'concat',
      '-safe', '0',
      '-i', tempFile,
      '-c', 'copy',
      '-movflags', 'use_metadata_tags',
      output,
    ];
    await execute(pathToFfmpeg, args);
    fs.unlinkSync(tempFile);
  }

  // exiftool -TagsFromFile input.mp4 -All:All -overwrite_original output.mp4
  {
    const args = [
      '-TagsFromFile', inputs[0],
      '-All:All',
      '-overwrite_original',
      output,
    ];
    await execute('exiftool', args);
  }
}

main();