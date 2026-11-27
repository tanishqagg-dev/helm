// The screenshot flow writes the real macOS clipboard. The test snapshots the
// user's clipboard first and puts it back afterwards.
import { execFileSync } from 'node:child_process'

const jxa = (script, input) => execFileSync('/usr/bin/osascript', ['-l', 'JavaScript', '-e', script],
  { encoding: 'utf8', maxBuffer: 1 << 30, input })

export function snapshotPasteboard() {
  return JSON.parse(jxa(`
    ObjC.import('AppKit')
    const pb = $.NSPasteboard.generalPasteboard
    const items = pb.pasteboardItems
    const out = []
    for (let i = 0; i < items.count; i++) {
      const item = items.objectAtIndex(i)
      const types = item.types
      const entry = {}
      for (let j = 0; j < types.count; j++) {
        const type = types.objectAtIndex(j).js
        const data = item.dataForType(type)
        if (!data.isNil()) entry[type] = data.base64EncodedStringWithOptions(0).js
      }
      out.push(entry)
    }
    JSON.stringify({ items: out })
  `))
}

export function restorePasteboard(snapshot) {
  jxa(`
    ObjC.import('AppKit')
    const input = $.NSFileHandle.fileHandleWithStandardInput.readDataToEndOfFile
    const snap = JSON.parse($.NSString.alloc.initWithDataEncoding(input, $.NSUTF8StringEncoding).js)
    const pb = $.NSPasteboard.generalPasteboard
    pb.clearContents
    const objects = $.NSMutableArray.alloc.init
    for (const entry of snap.items) {
      const item = $.NSPasteboardItem.alloc.init
      for (const type of Object.keys(entry)) {
        item.setDataForType($.NSData.alloc.initWithBase64EncodedStringOptions(entry[type], 0), type)
      }
      objects.addObject(item)
    }
    if (snap.items.length) pb.writeObjects(objects)
    'ok'
  `, JSON.stringify(snapshot))
}

export function pasteboardImage() {
  return JSON.parse(jxa(`
    ObjC.import('AppKit')
    const pb = $.NSPasteboard.generalPasteboard
    const types = []
    for (let i = 0; i < pb.types.count; i++) types.push(pb.types.objectAtIndex(i).js)
    let found = { type: null, width: 0, height: 0, bytes: 0 }
    for (const type of ['public.png', 'public.tiff']) {
      const data = pb.dataForType(type)
      if (data.isNil()) continue
      const rep = $.NSBitmapImageRep.imageRepWithData(data)
      found = { type, width: rep.isNil() ? 0 : Number(rep.pixelsWide), height: rep.isNil() ? 0 : Number(rep.pixelsHigh), bytes: Number(data.length) }
      break
    }
    JSON.stringify({ types, ...found })
  `))
}
