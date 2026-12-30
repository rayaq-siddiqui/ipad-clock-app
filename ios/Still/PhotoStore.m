#import "PhotoStore.h"

const NSUInteger PhotoStoreLimit = 99;

@implementation PhotoStore {
    NSString *_folder;
}

+ (instancetype)shared {
    static PhotoStore *store;
    static dispatch_once_t once;
    dispatch_once(&once, ^{ store = [[self alloc] init]; });
    return store;
}

- (instancetype)init {
    if ((self = [super init])) {
        NSString *support = NSSearchPathForDirectoriesInDomains(NSApplicationSupportDirectory, NSUserDomainMask, YES).firstObject;
        _folder = [support stringByAppendingPathComponent:@"Photos"];
        [[NSFileManager defaultManager] createDirectoryAtPath:_folder withIntermediateDirectories:YES attributes:nil error:nil];
    }
    return self;
}

// Photo identifiers contain slashes and never underscores, so this can be undone.
- (NSString *)nameForIdentifier:(NSString *)identifier {
    return [[identifier stringByReplacingOccurrencesOfString:@"/" withString:@"_"] stringByAppendingPathExtension:@"jpg"];
}

- (NSString *)pathForIdentifier:(NSString *)identifier {
    return [_folder stringByAppendingPathComponent:[self nameForIdentifier:identifier]];
}

- (NSArray<NSString *> *)names {
    NSArray *files = [[NSFileManager defaultManager] contentsOfDirectoryAtPath:_folder error:nil] ?: @[];
    files = [files filteredArrayUsingPredicate:[NSPredicate predicateWithFormat:@"pathExtension == 'jpg'"]];
    return [files sortedArrayUsingSelector:@selector(compare:)];
}

- (NSArray<NSString *> *)identifiers {
    NSMutableArray *identifiers = [NSMutableArray array];
    for (NSString *name in [self names]) {
        [identifiers addObject:[name.stringByDeletingPathExtension stringByReplacingOccurrencesOfString:@"_" withString:@"/"]];
    }
    return identifiers;
}

- (BOOL)saveImage:(UIImage *)image identifier:(NSString *)identifier {
    return [UIImageJPEGRepresentation(image, 0.8) writeToFile:[self pathForIdentifier:identifier] atomically:YES];
}

- (void)removePhotoWithIdentifier:(NSString *)identifier {
    [[NSFileManager defaultManager] removeItemAtPath:[self pathForIdentifier:identifier] error:nil];
}

- (void)removeAll {
    for (NSString *name in [self names]) {
        [[NSFileManager defaultManager] removeItemAtPath:[_folder stringByAppendingPathComponent:name] error:nil];
    }
}

// Decodes here, off the main thread, so showing the photo doesn't stall the fade.
- (UIImage *)decodedImageNamed:(NSString *)name {
    UIImage *image = [UIImage imageWithContentsOfFile:[_folder stringByAppendingPathComponent:name]];
    if (!image) { return nil; }
    UIGraphicsBeginImageContextWithOptions(image.size, YES, 1);
    [image drawAtPoint:CGPointZero];
    UIImage *decoded = UIGraphicsGetImageFromCurrentImageContext();
    UIGraphicsEndImageContext();
    return decoded;
}

@end
