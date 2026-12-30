#import <UIKit/UIKit.h>
#import <Photos/Photos.h>

// A grid of the photo library with the clock's photos ticked. iOS 9's own picker allows only one photo at a time.
@interface PhotoPickerController : UICollectionViewController
@property (nonatomic, copy) void (^finished)(NSUInteger failed);
@end
