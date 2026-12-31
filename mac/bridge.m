// What the window library doesn't offer: files opened from Finder, and drawing a picture to a file.
#import <AppKit/AppKit.h>
#import <CoreText/CoreText.h>
#import <objc/runtime.h>
#include <fcntl.h>
#include <unistd.h>

static NSMutableArray<NSString *> *waiting;
static int ends[2] = {-1, -1};

static void open_urls(id self, SEL cmd, NSApplication *app, NSArray<NSURL *> *urls) {
    (void)self; (void)cmd; (void)app;
    for (NSURL *u in urls) if (u.isFileURL && u.path) [waiting addObject:u.path];
    char one = 1;
    if (waiting.count > 0) (void)!write(ends[1], &one, 1);
}

// Call before the first window opens. Answers a descriptor that turns readable when files arrive, or -1.
int32_t masar_inbox(void) {
    if (ends[0] >= 0) return ends[0];
    Class c = objc_getClass("UiAppDelegate");
    if (!c || pipe(ends) != 0) return -1;
    for (int i = 0; i < 2; i++) { fcntl(ends[i], F_SETFL, O_NONBLOCK); fcntl(ends[i], F_SETFD, FD_CLOEXEC); }
    waiting = [NSMutableArray new];
    class_addMethod(c, @selector(application:openURLs:), (IMP)open_urls, "v@:@@");
    return ends[0];
}

// Copies the latest file's path and forgets the rest: the window holds one chart. 0 when none.
int32_t masar_take(uint8_t *out, size_t room) {
    char drop[64];
    while (ends[0] >= 0 && read(ends[0], drop, sizeof drop) > 0) {}
    NSData *d = [waiting.lastObject dataUsingEncoding:NSUTF8StringEncoding];
    [waiting removeAllObjects];
    if (!d || d.length == 0 || d.length > room) return 0;
    memcpy(out, d.bytes, d.length);
    return (int32_t)d.length;
}

// Draws SVG pages, each ended by a NUL, into a PDF with one page each, or the first into a PNG. 0 on success.
int32_t masar_draw(const uint8_t *svg, size_t n, const uint8_t *path, size_t pn, int32_t pdf) {
    @autoreleasepool {
        NSString *to = [[NSString alloc] initWithBytes:path length:pn encoding:NSUTF8StringEncoding];
        if (!to) return 1;
        NSMutableArray<NSImage *> *pages = [NSMutableArray new];
        size_t from = 0;
        for (size_t i = 0; i < n; i++) {
            if (svg[i] != 0) continue;
            NSImage *im = [[NSImage alloc] initWithData:[NSData dataWithBytes:svg + from length:i - from]];
            if (!im || im.size.width < 1) return 2;
            [pages addObject:im];
            from = i + 1;
        }
        if (pages.count == 0) return 2;
        NSMutableData *out = [NSMutableData new];
        if (pdf) {
            CGDataConsumerRef sink = CGDataConsumerCreateWithCFData((__bridge CFMutableDataRef)out);
            CGContextRef c = CGPDFContextCreate(sink, NULL, NULL);
            CGDataConsumerRelease(sink);
            if (!c) return 3;
            for (NSImage *im in pages) {
                CGRect box = CGRectMake(0, 0, im.size.width, im.size.height);
                CGContextBeginPage(c, &box);
                [NSGraphicsContext saveGraphicsState];
                NSGraphicsContext.currentContext = [NSGraphicsContext graphicsContextWithCGContext:c flipped:NO];
                [im drawInRect:box];
                [NSGraphicsContext restoreGraphicsState];
                CGContextEndPage(c);
            }
            CGPDFContextClose(c);
            CGContextRelease(c);
        } else {
            NSImage *im = pages[0];
            // Twice the size reads well in print, held under what an image can sensibly be.
            CGFloat k = MIN(2.0, 12000.0 / MAX(im.size.width, im.size.height));
            NSBitmapImageRep *rep = [[NSBitmapImageRep alloc] initWithBitmapDataPlanes:NULL pixelsWide:(NSInteger)ceil(im.size.width * k)
                pixelsHigh:(NSInteger)ceil(im.size.height * k) bitsPerSample:8 samplesPerPixel:4 hasAlpha:YES isPlanar:NO
                colorSpaceName:NSCalibratedRGBColorSpace bytesPerRow:0 bitsPerPixel:0];
            if (!rep) return 3;
            [NSGraphicsContext saveGraphicsState];
            NSGraphicsContext.currentContext = [NSGraphicsContext graphicsContextWithBitmapImageRep:rep];
            [im drawInRect:NSMakeRect(0, 0, rep.pixelsWide, rep.pixelsHigh)];
            [NSGraphicsContext restoreGraphicsState];
            NSData *d = [rep representationUsingType:NSBitmapImageFileTypePNG properties:@{}];
            if (!d) return 3;
            [out setData:d];
        }
        return [out writeToFile:to atomically:YES] ? 0 : 4;
    }
}
