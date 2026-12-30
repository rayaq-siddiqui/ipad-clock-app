#import <UIKit/UIKit.h>

@protocol SettingsViewControllerDelegate <NSObject>
- (void)settingsDidChangeClock;
- (void)settingsDidChangePhotos;
@end

@interface SettingsViewController : UITableViewController
@property (nonatomic, weak) id<SettingsViewControllerDelegate> delegate;
+ (BOOL)usesAnalogClock;
@end
