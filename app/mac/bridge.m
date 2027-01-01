// What the window library doesn't offer: menus, files opened from Finder, pictures, printing and updates.
#import <AppKit/AppKit.h>
#import <CommonCrypto/CommonDigest.h>
#import <CoreText/CoreText.h>
#import <PDFKit/PDFKit.h>
#import <Security/Security.h>
#import <objc/runtime.h>
#include <fcntl.h>
#include <unistd.h>

// Lines for the app to read, oldest first: "file:PATH", "menu:NAME" or "news:NEWS".
static NSMutableArray<NSString *> *waiting;
static int ends[2] = {-1, -1};

static void say(NSString *line) {
    char one = 1;
    @synchronized(NSApplication.class) { [waiting addObject:line]; }
    if (ends[1] >= 0) (void)!write(ends[1], &one, 1);
}

static void open_urls(id self, SEL cmd, NSApplication *app, NSArray<NSURL *> *urls) {
    (void)self; (void)cmd; (void)app;
    // The window holds one chart, so the last file wins.
    NSURL *u = urls.lastObject;
    if (u.isFileURL && u.path) say([@"file:" stringByAppendingString:u.path]);
}

// Call before the first window opens. Answers a descriptor that turns readable when a line arrives, or -1.
int32_t masar_inbox(void) {
    if (ends[0] >= 0) return ends[0];
    Class c = objc_getClass("UiAppDelegate");
    if (!c || pipe(ends) != 0) return -1;
    for (int i = 0; i < 2; i++) { fcntl(ends[i], F_SETFL, O_NONBLOCK); fcntl(ends[i], F_SETFD, FD_CLOEXEC); }
    waiting = [NSMutableArray new];
    NSNotificationCenter *center = NSNotificationCenter.defaultCenter;
    [center addObserverForName:NSApplicationDidResignActiveNotification object:nil queue:nil usingBlock:^(NSNotification *n) { (void)n; say(@"focus:0"); }];
    [center addObserverForName:NSApplicationDidBecomeActiveNotification object:nil queue:nil usingBlock:^(NSNotification *n) { (void)n; say(@"focus:1"); }];
    class_addMethod(c, @selector(application:openURLs:), (IMP)open_urls, "v@:@@");
    return ends[0];
}

static int32_t hand(NSString *text, uint8_t *out, size_t room) {
    NSData *d = [text dataUsingEncoding:NSUTF8StringEncoding];
    if (!d || d.length == 0 || d.length > room) return 0;
    memcpy(out, d.bytes, d.length);
    return (int32_t)d.length;
}

// Copies the oldest line and forgets it. 0 when none.
int32_t masar_take(uint8_t *out, size_t room) {
    char drop[64];
    while (ends[0] >= 0 && read(ends[0], drop, sizeof drop) > 0) {}
    NSString *line = nil;
    @synchronized(NSApplication.class) {
        line = waiting.firstObject;
        if (line) [waiting removeObjectAtIndex:0];
        char one = 1;
        if (waiting.count > 0) (void)!write(ends[1], &one, 1);
    }
    return line ? hand(line, out, room) : 0;
}

// The app's own folder, for its icon; 0 outside a bundle.
int32_t masar_bundle(uint8_t *out, size_t room) {
    NSString *at = NSBundle.mainBundle.bundlePath;
    return [at.pathExtension isEqualToString:@"app"] ? hand(at, out, room) : 0;
}

@interface MasarMenus : NSObject
@end
@implementation MasarMenus
- (void)pick:(NSMenuItem *)item { say([@"menu:" stringByAppendingString:item.representedObject]); }
@end

static MasarMenus *menus;

static NSMenuItem *entry(NSMenu *m, NSString *title, NSString *name, NSString *key) {
    if (!menus) menus = [MasarMenus new];
    NSMenuItem *i = [[NSMenuItem alloc] initWithTitle:title action:@selector(pick:) keyEquivalent:key];
    i.target = menus;
    i.representedObject = name;
    [m addItem:i];
    return i;
}

static void title(NSMenu *m, SEL action, NSString *text) {
    for (NSMenuItem *i in m.itemArray) if (i.action == action) i.title = text;
}

static NSMenu *submenu(NSMenu *bar, NSString *name, NSInteger at) {
    NSMenuItem *i = [NSMenuItem new];
    i.tag = 7;
    i.submenu = [[NSMenu alloc] initWithTitle:name];
    [bar insertItem:i atIndex:MIN(at, bar.numberOfItems)];
    return i.submenu;
}

// Fills the menu bar in the app's own language. `recent` holds file paths, one to a line.
void masar_menus(int32_t arabic, const uint8_t *recent, size_t n) {
    NSMenu *bar = NSApp.mainMenu;
    if (!bar || bar.numberOfItems < 4) return;
#define T(ar, en) (arabic ? @ar : @en)
    // Take out what an earlier call put in.
    for (NSInteger i = bar.numberOfItems - 1; i >= 0; i--) {
        if ([bar itemAtIndex:i].tag == 7) { [bar removeItemAtIndex:i]; continue; }
        NSMenu *m = [bar itemAtIndex:i].submenu;
        for (NSInteger k = m.numberOfItems - 1; k >= 0; k--) if ([m itemAtIndex:k].tag == 7) [m removeItemAtIndex:k];
    }
    NSMenu *app = [bar itemAtIndex:0].submenu, *edit = [bar itemAtIndex:1].submenu, *view = [bar itemAtIndex:2].submenu, *win = [bar itemAtIndex:3].submenu;
    title(app, @selector(hide:), T("إخفاء مسار", "Hide Masar"));
    title(app, @selector(hideOtherApplications:), T("إخفاء الآخرين", "Hide Others"));
    title(app, @selector(unhideAllApplications:), T("إظهار الكل", "Show All"));
    title(app, @selector(cmdQuit:), T("إنهاء مسار", "Quit Masar"));
    NSMenu *top = [NSMenu new];
    entry(top, T("حول مسار", "About Masar"), @"about", @"");
    entry(top, T("البحث عن تحديثات…", "Check for Updates…"), @"updates", @"");
    [top addItem:NSMenuItem.separatorItem];
    for (NSInteger at = 0; top.numberOfItems > 0; at++) {
        NSMenuItem *i = [top itemAtIndex:0];
        [top removeItemAtIndex:0];
        i.tag = 7;
        [app insertItem:i atIndex:at];
    }
    edit.title = T("تعديل", "Edit");
    title(edit, @selector(undo:), T("تراجع", "Undo"));
    title(edit, @selector(redo:), T("إعادة", "Redo"));
    title(edit, @selector(cut:), T("قص", "Cut"));
    title(edit, @selector(copy:), T("نسخ", "Copy"));
    title(edit, @selector(paste:), T("لصق", "Paste"));
    title(edit, @selector(selectAll:), T("تحديد الكل", "Select All"));
    win.title = T("نافذة", "Window");
    title(win, @selector(performMiniaturize:), T("تصغير إلى Dock", "Minimize"));
    title(win, @selector(performZoom:), T("تكبير النافذة", "Zoom"));
    title(win, @selector(performClose:), T("إغلاق", "Close"));

    NSMenu *file = submenu(bar, T("ملف", "File"), 1);
    entry(file, T("جديد", "New"), @"new", @"n");
    entry(file, T("فتح…", "Open…"), @"open", @"o");
    NSString *list = [[NSString alloc] initWithBytes:recent length:n encoding:NSUTF8StringEncoding];
    if (list.length > 0) {
        NSMenuItem *holder = [file addItemWithTitle:T("فتح الأخيرة", "Open Recent") action:nil keyEquivalent:@""];
        holder.submenu = [NSMenu new];
        NSArray<NSString *> *paths = [list componentsSeparatedByString:@"\n"];
        for (NSUInteger i = 0; i < paths.count; i++) {
            NSMenuItem *one = entry(holder.submenu, paths[i].lastPathComponent, [NSString stringWithFormat:@"recent:%lu", i], @"");
            one.toolTip = paths[i];
        }
        [holder.submenu addItem:NSMenuItem.separatorItem];
        entry(holder.submenu, T("مسح القائمة", "Clear Menu"), @"forget", @"");
    }
    entry(file, T("أمثلة", "Examples"), @"examples", @"");
    entry(file, T("تمارين", "Exercises"), @"exercises", @"");
    entry(file, T("مجموعة أسئلة جديدة", "New Question Set"), @"newset", @"");
    entry(file, T("إنشاء أسئلة بالذكاء الاصطناعي…", "Make Questions with AI…"), @"make", @"");
    [file addItem:NSMenuItem.separatorItem];
    entry(file, T("حفظ", "Save"), @"save", @"s");
    entry(file, T("حفظ باسم…", "Save As…"), @"saveas", @"S");
    entry(file, T("تصدير…", "Export…"), @"export", @"e");
    [file addItem:NSMenuItem.separatorItem];
    entry(file, T("طباعة…", "Print…"), @"print", @"p");

    NSMenu *chart = submenu(bar, T("المخطط", "Chart"), 3);
    entry(chart, T("إضافة شكل", "Add Shape"), @"add", @"\r");
    entry(chart, T("تكرار", "Duplicate"), @"duplicate", @"d");
    entry(chart, T("حذف", "Delete"), @"delete", @"");
    [chart addItem:NSMenuItem.separatorItem];
    entry(chart, T("نقل لأعلى", "Move Up"), @"up", @"");
    entry(chart, T("نقل لأسفل", "Move Down"), @"down", @"");
    [chart addItem:NSMenuItem.separatorItem];
    entry(chart, T("دالة جديدة", "New Function"), @"function", @"");
    entry(chart, T("الدالة السابقة", "Previous Function"), @"previous", @"[");
    entry(chart, T("الدالة التالية", "Next Function"), @"next", @"]");

    NSMenu *run = submenu(bar, T("تشغيل", "Run"), 4);
    entry(run, T("تشغيل أو إيقاف مؤقت", "Run or Pause"), @"run", @"r");
    entry(run, T("خطوة", "Step"), @"step", @"'");
    entry(run, T("خطوة للخلف", "Step Back"), @"back", @";");
    entry(run, T("إنهاء", "Stop"), @"stop", @".");

    view.title = T("عرض", "View");
    NSArray *shown = @[ T("الشاشة", "Console"), T("المتغيرات", "Variables"), T("التتبع", "Trace"), T("الكود", "Code") ];
    NSMenu *more = [NSMenu new];
    for (NSUInteger i = 0; i < shown.count; i++) entry(more, shown[i], [NSString stringWithFormat:@"panel:%lu", i], [NSString stringWithFormat:@"%lu", i + 1]);
    [more addItem:NSMenuItem.separatorItem];
    entry(more, T("تكبير", "Zoom In"), @"larger", @"=");
    entry(more, T("تصغير", "Zoom Out"), @"smaller", @"-");
    entry(more, T("الحجم الأصلي", "Actual Size"), @"actual", @"0");
    [more addItem:NSMenuItem.separatorItem];
    entry(more, T("فاتح أو داكن", "Light or Dark"), @"dark", @"");
    entry(more, T("English", "العربية"), @"language", @"");
    [more addItem:NSMenuItem.separatorItem];
    for (NSInteger at = 0; more.numberOfItems > 0; at++) {
        NSMenuItem *i = [more itemAtIndex:0];
        [more removeItemAtIndex:0];
        i.tag = 7;
        [view insertItem:i atIndex:at];
    }

    NSMenu *help = submenu(bar, T("مساعدة", "Help"), bar.numberOfItems);
    entry(help, T("اختصارات الكيبورد", "Keyboard Shortcuts"), @"keys", @"/");
    entry(help, T("صفحة مسار", "Masar Website"), @"home", @"");
    entry(help, T("الإبلاغ عن مشكلة", "Report a Problem"), @"issues", @"");
}

// The menu for the selected shapes, at the pointer. Returns once it closes; the choice arrives as a line.
void masar_popup(int32_t arabic, int32_t one, int32_t can_paste) {
    NSMenu *m = [NSMenu new];
    m.userInterfaceLayoutDirection = arabic ? NSUserInterfaceLayoutDirectionRightToLeft : NSUserInterfaceLayoutDirectionLeftToRight;
    if (one) { entry(m, T("تعديل", "Edit"), @"edit", @""); [m addItem:NSMenuItem.separatorItem]; }
    entry(m, T("قص", "Cut"), @"cut", @"");
    entry(m, T("نسخ", "Copy"), @"copy", @"");
    if (can_paste) entry(m, T("لصق بعده", "Paste After"), @"paste", @"");
    entry(m, T("تكرار", "Duplicate"), @"duplicate", @"");
    [m addItem:NSMenuItem.separatorItem];
    entry(m, T("إضافة شكل بعده", "Add Shape After"), @"add", @"");
    entry(m, T("نقل لأعلى", "Move Up"), @"up", @"");
    entry(m, T("نقل لأسفل", "Move Down"), @"down", @"");
    [m addItem:NSMenuItem.separatorItem];
    entry(m, T("حذف", "Delete"), @"delete", @"");
    [m popUpMenuPositioningItem:nil atLocation:NSEvent.mouseLocation inView:nil];
}
#undef T

void masar_visit(int32_t page) {
    NSArray *pages = @[ @"https://github.com/jabaliov/masar", @"https://github.com/jabaliov/masar/issues", @"https://github.com/jabaliov/masar/releases/latest",
                        @"http://www.flowgorithm.org", @"https://blood-lang.org", @"https://github.com/jabaliov", @"https://jabaliov.github.io/masar/teacher.html" ];
    if (page >= 0 && page < (int32_t)pages.count) [NSWorkspace.sharedWorkspace openURL:[NSURL URLWithString:pages[page]]];
}

// Updates. Nothing here runs until asked, and nothing replaces the app until the person relaunches.

static NSString *const RELEASES = @"https://github.com/jabaliov/masar/releases";
static NSURL *staged;

static NSURLSession *web(void) {
    static NSURLSession *s;
    static dispatch_once_t once;
    dispatch_once(&once, ^{
        NSURLSessionConfiguration *c = NSURLSessionConfiguration.ephemeralSessionConfiguration;
        c.timeoutIntervalForRequest = 20;
        s = [NSURLSession sessionWithConfiguration:c];
    });
    return s;
}

static BOOL plain_version(NSString *v) {
    return [v rangeOfString:@"^[0-9]{1,4}\\.[0-9]{1,4}\\.[0-9]{1,4}$" options:NSRegularExpressionSearch].location == 0;
}

// The latest release page redirects to its version, so its address is all that's needed.
void masar_check(void) {
    NSMutableURLRequest *r = [NSMutableURLRequest requestWithURL:[NSURL URLWithString:[RELEASES stringByAppendingString:@"/latest"]]];
    r.HTTPMethod = @"HEAD";
    [[web() dataTaskWithRequest:r completionHandler:^(NSData *d, NSURLResponse *a, NSError *e) {
        (void)d;
        NSString *v = a.URL.lastPathComponent;
        if ([v hasPrefix:@"v"]) v = [v substringFromIndex:1];
        BOOL ok = !e && ((NSHTTPURLResponse *)a).statusCode == 200 && [a.URL.host isEqualToString:@"github.com"] && plain_version(v);
        say(ok ? [@"news:version:" stringByAppendingString:v] : @"news:offline");
    }] resume];
}

static BOOL sealed(NSURL *app) {
    SecStaticCodeRef code = NULL;
    if (SecStaticCodeCreateWithPath((__bridge CFURLRef)app, kSecCSDefaultFlags, &code) != errSecSuccess) return NO;
    OSStatus s = SecStaticCodeCheckValidity(code, kSecCSStrictValidate | kSecCSCheckAllArchitectures | kSecCSCheckNestedCode, NULL);
    CFRelease(code);
    return s == errSecSuccess;
}

static NSString *digest(NSData *d) {
    unsigned char h[CC_SHA256_DIGEST_LENGTH];
    CC_SHA256(d.bytes, (CC_LONG)d.length, h);
    NSMutableString *s = [NSMutableString new];
    for (int i = 0; i < CC_SHA256_DIGEST_LENGTH; i++) [s appendFormat:@"%02x", h[i]];
    return s;
}

// Unpacks a checked download beside the app and checks what came out. Answers the news to report.
static NSString *stage(NSData *zip, NSString *version) {
    NSFileManager *fm = NSFileManager.defaultManager;
    NSURL *me = NSBundle.mainBundle.bundleURL;
    // On the app's own disk, so that putting it in place is a rename.
    NSURL *room = [fm URLForDirectory:NSItemReplacementDirectory inDomain:NSUserDomainMask appropriateForURL:me create:YES error:nil];
    if (!room || ![fm isWritableFileAtPath:me.URLByDeletingLastPathComponent.path] || [me.path containsString:@"/AppTranslocation/"]) return @"news:fixed";
    NSURL *file = [room URLByAppendingPathComponent:@"Masar.zip"], *out = [room URLByAppendingPathComponent:@"new"];
    if (![zip writeToURL:file atomically:YES]) return @"news:fixed";
    NSTask *t = [NSTask new];
    t.executableURL = [NSURL fileURLWithPath:@"/usr/bin/ditto"];
    t.arguments = @[ @"-x", @"-k", file.path, out.path ];
    if (![t launchAndReturnError:nil]) return @"news:refused";
    [t waitUntilExit];
    NSURL *app = [out URLByAppendingPathComponent:@"Masar.app"];
    NSDictionary *info = [NSDictionary dictionaryWithContentsOfURL:[app URLByAppendingPathComponent:@"Contents/Info.plist"]];
    BOOL ok = t.terminationStatus == 0 && [info[@"CFBundleIdentifier"] isEqual:NSBundle.mainBundle.bundleIdentifier]
        && [info[@"CFBundleShortVersionString"] isEqual:version] && sealed(app);
    if (!ok) { [fm removeItemAtURL:room error:nil]; return @"news:refused"; }
    @synchronized(NSApplication.class) { staged = app; }
    return @"news:ready";
}

// Downloads a release and checks it against its published SHA-256 before unpacking it.
void masar_fetch(const uint8_t *version, size_t n) {
    NSString *v = [[NSString alloc] initWithBytes:version length:n encoding:NSUTF8StringEncoding];
    if (!v || !plain_version(v) || !NSBundle.mainBundle.bundleIdentifier) { say(@"news:refused"); return; }
    NSString *base = [NSString stringWithFormat:@"%@/download/v%@/Masar.zip", RELEASES, v];
    [[web() dataTaskWithURL:[NSURL URLWithString:[base stringByAppendingString:@".sha256"]] completionHandler:^(NSData *sum, NSURLResponse *a, NSError *e) {
        if (e) { say(@"news:offline"); return; }
        NSString *text = sum ? [[NSString alloc] initWithData:sum encoding:NSUTF8StringEncoding] : nil;
        NSString *want = [[text componentsSeparatedByCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet].firstObject lowercaseString];
        if (((NSHTTPURLResponse *)a).statusCode != 200 || want.length != 64) { say(@"news:refused"); return; }
        [[web() dataTaskWithURL:[NSURL URLWithString:base] completionHandler:^(NSData *zip, NSURLResponse *b, NSError *f) {
            if (f) { say(@"news:offline"); return; }
            if (((NSHTTPURLResponse *)b).statusCode != 200 || ![digest(zip) isEqualToString:want]) { say(@"news:refused"); return; }
            say(stage(zip, v));
        }] resume];
    }] resume];
}

// Puts the downloaded app in this one's place and starts it once this one has quit, with `file` open. 0 on success.
int32_t masar_swap(const uint8_t *file, size_t n) {
    NSFileManager *fm = NSFileManager.defaultManager;
    NSURL *me = NSBundle.mainBundle.bundleURL, *app = staged;
    if (!app || !sealed(app)) return 1;
    NSURL *old = [app.URLByDeletingLastPathComponent.URLByDeletingLastPathComponent URLByAppendingPathComponent:@"Old Masar.app"];
    if (![fm moveItemAtURL:me toURL:old error:nil]) return 2;
    if (![fm moveItemAtURL:app toURL:me error:nil]) { [fm moveItemAtURL:old toURL:me error:nil]; return 3; }
    NSString *path = [[NSString alloc] initWithBytes:file length:n encoding:NSUTF8StringEncoding] ?: @"";
    NSTask *t = [NSTask new];
    t.executableURL = [NSURL fileURLWithPath:@"/bin/sh"];
    // Waits for this process to end, opens the new app, then removes the old copy's temporary folder.
    t.arguments = @[ @"-c", @"while kill -0 \"$1\" 2>/dev/null; do sleep 0.2; done; if [ -n \"$4\" ]; then open -a \"$2\" \"$4\"; else open \"$2\"; fi; rm -rf \"$3\"",
                     @"masar", [NSString stringWithFormat:@"%d", getpid()], me.path, old.URLByDeletingLastPathComponent.path, path ];
    staged = nil;
    if (![t launchAndReturnError:nil]) return 4;
    return 0;
}

// Draws SVG pages, each ended by a NUL, to `path`. Kinds: 0 the first page as a PNG,
// 1 all as a PDF with one page each, 2 the first to the clipboard, 3 all to the printer. 0 on success.
int32_t masar_draw(const uint8_t *svg, size_t n, const uint8_t *path, size_t pn, int32_t kind) {
    BOOL pdf = kind == 1 || kind == 3;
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
        if (kind == 2) {
            [NSPasteboard.generalPasteboard clearContents];
            return [NSPasteboard.generalPasteboard setData:out forType:NSPasteboardTypePNG] ? 0 : 4;
        }
        if (kind == 3) {
            PDFDocument *doc = [[PDFDocument alloc] initWithData:out];
            NSPrintOperation *job = [doc printOperationForPrintInfo:NSPrintInfo.sharedPrintInfo scalingMode:kPDFPrintPageScaleDownToFit autoRotate:NO];
            if (!job) return 3;
            [job runOperation];
            return 0;
        }
        return [out writeToFile:to atomically:YES] ? 0 : 4;
    }
}
