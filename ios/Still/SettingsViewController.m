#import "SettingsViewController.h"
#import "PhotoPickerController.h"
#import "PhotoStore.h"

static NSString *const AnalogKey = @"AnalogClock";

@implementation SettingsViewController

+ (BOOL)usesAnalogClock {
    return [[NSUserDefaults standardUserDefaults] boolForKey:AnalogKey];
}

- (void)viewDidLoad {
    [super viewDidLoad];
    self.title = @"Settings";
    self.navigationItem.rightBarButtonItem = [[UIBarButtonItem alloc] initWithBarButtonSystemItem:UIBarButtonSystemItemDone
                                                                                          target:self action:@selector(close)];
}

- (void)viewWillAppear:(BOOL)animated {
    [super viewWillAppear:animated];
    [self.tableView reloadData];
}

- (void)close {
    [self dismissViewControllerAnimated:YES completion:nil];
}

- (NSInteger)numberOfSectionsInTableView:(UITableView *)tableView { return 2; }

- (NSInteger)tableView:(UITableView *)tableView numberOfRowsInSection:(NSInteger)section { return 2; }

- (NSString *)tableView:(UITableView *)tableView titleForHeaderInSection:(NSInteger)section {
    return section == 0 ? @"Clock" : @"Photos";
}

- (NSString *)tableView:(UITableView *)tableView titleForFooterInSection:(NSInteger)section {
    if (section == 0) { return nil; }
    return [NSString stringWithFormat:@"%lu of %lu photos. A new one appears every 15 minutes.",
            (unsigned long)[[PhotoStore shared] names].count, (unsigned long)PhotoStoreLimit];
}

- (UITableViewCell *)tableView:(UITableView *)tableView cellForRowAtIndexPath:(NSIndexPath *)path {
    UITableViewCell *cell = [[UITableViewCell alloc] initWithStyle:UITableViewCellStyleDefault reuseIdentifier:nil];
    if (path.section == 0) {
        cell.textLabel.text = path.row == 0 ? @"Digital" : @"Analog";
        BOOL chosen = [SettingsViewController usesAnalogClock] == (path.row == 1);
        cell.accessoryType = chosen ? UITableViewCellAccessoryCheckmark : UITableViewCellAccessoryNone;
    } else if (path.row == 0) {
        cell.textLabel.text = @"Choose photos";
        cell.accessoryType = UITableViewCellAccessoryDisclosureIndicator;
    } else {
        cell.textLabel.text = @"Remove all photos";
        cell.textLabel.textColor = [UIColor redColor];
    }
    return cell;
}

- (void)tableView:(UITableView *)tableView didSelectRowAtIndexPath:(NSIndexPath *)path {
    [tableView deselectRowAtIndexPath:path animated:YES];
    if (path.section == 0) {
        [[NSUserDefaults standardUserDefaults] setBool:path.row == 1 forKey:AnalogKey];
        [tableView reloadData];
        [self.delegate settingsDidChangeClock];
    } else if (path.row == 0) {
        [self choosePhotos];
    } else {
        [self confirmRemoval];
    }
}

- (void)choosePhotos {
    [PHPhotoLibrary requestAuthorization:^(PHAuthorizationStatus status) {
        dispatch_async(dispatch_get_main_queue(), ^{
            if (status == PHAuthorizationStatusDenied || status == PHAuthorizationStatusRestricted) {
                [self showMessage:@"Still can't see your photos" detail:@"Turn on Photos for Still in the iPad's Settings → Privacy → Photos."];
                return;
            }
            PhotoPickerController *picker = [[PhotoPickerController alloc] init];
            __weak SettingsViewController *weakSelf = self;
            picker.finished = ^(NSUInteger failed) {
                SettingsViewController *settings = weakSelf;
                [settings.delegate settingsDidChangePhotos];
                [settings.navigationController popViewControllerAnimated:YES];
                if (failed) {
                    [settings showMessage:@"Some photos were skipped"
                                   detail:[NSString stringWithFormat:@"%lu could not be copied. If they are in iCloud, connect to Wi-Fi and choose them again.", (unsigned long)failed]];
                }
            };
            [self.navigationController pushViewController:picker animated:YES];
        });
    }];
}

- (void)confirmRemoval {
    UIAlertController *alert = [UIAlertController alertControllerWithTitle:@"Remove all photos from the clock?"
                                                                   message:@"The originals in Photos stay."
                                                            preferredStyle:UIAlertControllerStyleAlert];
    [alert addAction:[UIAlertAction actionWithTitle:@"Cancel" style:UIAlertActionStyleCancel handler:nil]];
    [alert addAction:[UIAlertAction actionWithTitle:@"Remove" style:UIAlertActionStyleDestructive handler:^(UIAlertAction *action) {
        [[PhotoStore shared] removeAll];
        [self.tableView reloadData];
        [self.delegate settingsDidChangePhotos];
    }]];
    [self presentViewController:alert animated:YES completion:nil];
}

- (void)showMessage:(NSString *)title detail:(NSString *)detail {
    UIAlertController *alert = [UIAlertController alertControllerWithTitle:title message:detail preferredStyle:UIAlertControllerStyleAlert];
    [alert addAction:[UIAlertAction actionWithTitle:@"OK" style:UIAlertActionStyleDefault handler:nil]];
    [self presentViewController:alert animated:YES completion:nil];
}

@end
