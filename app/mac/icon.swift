// Draws the app icon: swift mac/icon.swift OUTPUT.iconset
import AppKit
let out = CommandLine.arguments[1]
try! FileManager.default.createDirectory(atPath: out, withIntermediateDirectories: true)
func draw(_ px: Int) -> Data {
    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: px, pixelsHigh: px, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    let t = NSAffineTransform(); t.scale(by: CGFloat(px) / 1024); t.concat()
    let tile = NSBezierPath(roundedRect: NSRect(x: 100, y: 100, width: 824, height: 824), xRadius: 186, yRadius: 186)
    NSGradient(starting: NSColor(srgbRed: 0.25, green: 0.60, blue: 1, alpha: 1), ending: NSColor(srgbRed: 0.02, green: 0.28, blue: 0.78, alpha: 1))!.draw(in: tile, angle: -90)
    NSColor.white.setStroke(); NSColor.white.setFill()
    let wire = NSBezierPath(); wire.lineWidth = 30; wire.lineJoinStyle = .round
    wire.move(to: NSPoint(x: 512, y: 740)); wire.line(to: NSPoint(x: 512, y: 600))
    wire.move(to: NSPoint(x: 400, y: 510)); wire.line(to: NSPoint(x: 316, y: 510)); wire.line(to: NSPoint(x: 316, y: 340))
    wire.move(to: NSPoint(x: 624, y: 510)); wire.line(to: NSPoint(x: 708, y: 510)); wire.line(to: NSPoint(x: 708, y: 340))
    wire.stroke()
    NSBezierPath(roundedRect: NSRect(x: 382, y: 724, width: 260, height: 104), xRadius: 52, yRadius: 52).fill()
    let d = NSBezierPath(); d.move(to: NSPoint(x: 512, y: 634)); d.line(to: NSPoint(x: 654, y: 510)); d.line(to: NSPoint(x: 512, y: 386)); d.line(to: NSPoint(x: 370, y: 510)); d.close(); d.fill()
    NSBezierPath(roundedRect: NSRect(x: 206, y: 226, width: 220, height: 124), xRadius: 26, yRadius: 26).fill()
    NSBezierPath(roundedRect: NSRect(x: 598, y: 226, width: 220, height: 124), xRadius: 26, yRadius: 26).fill()
    NSGraphicsContext.restoreGraphicsState()
    return rep.representation(using: .png, properties: [:])!
}
for s in [16, 32, 128, 256, 512] {
    try! draw(s).write(to: URL(fileURLWithPath: "\(out)/icon_\(s)x\(s).png"))
    try! draw(s * 2).write(to: URL(fileURLWithPath: "\(out)/icon_\(s)x\(s)@2x.png"))
}
