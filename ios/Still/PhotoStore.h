#import <UIKit/UIKit.h>

extern const NSUInteger PhotoStoreLimit;

// The app's own small copies of the chosen photos. Nothing here touches the originals in Photos.
@interface PhotoStore : NSObject
+ (instancetype)shared;
- (NSArray<NSString *> *)names;
- (NSArray<NSString *> *)identifiers;
- (BOOL)saveImage:(UIImage *)image identifier:(NSString *)identifier;
- (void)removePhotoWithIdentifier:(NSString *)identifier;
- (void)removeAll;
- (UIImage *)decodedImageNamed:(NSString *)name;
@end
