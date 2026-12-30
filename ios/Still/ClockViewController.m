#import "ClockViewController.h"
#import "AnalogClockView.h"
#import "PhotoStore.h"
#import "SettingsViewController.h"

static const NSTimeInterval PhotoInterval = 15 * 60;

@interface ClockViewController () <SettingsViewControllerDelegate>
@end

@implementation ClockViewController {
    UIImageView *_photo;
    UIView *_shade;
    UILabel *_digital;
    AnalogClockView *_analog;
    UILabel *_date;
    UIButton *_settings;
    NSDateFormatter *_timeFormat, *_periodFormat, *_dateFormat;
    NSTimer *_clockTimer, *_photoTimer;
    NSString *_shownName;
    dispatch_queue_t _photoQueue;
}

- (void)viewDidLoad {
    [super viewDidLoad];
    _photoQueue = dispatch_queue_create("still.photos", DISPATCH_QUEUE_SERIAL);
    self.view.backgroundColor = [UIColor colorWithRed:0.1 green:0.15 blue:0.13 alpha:1];

    _photo = [[UIImageView alloc] init];
    _photo.contentMode = UIViewContentModeScaleAspectFill;
    _photo.clipsToBounds = YES;
    [self.view addSubview:_photo];

    _shade = [[UIView alloc] init];
    _shade.backgroundColor = [UIColor colorWithWhite:0 alpha:0.33];
    [self.view addSubview:_shade];

    _digital = [self label];
    _digital.accessibilityIdentifier = @"digital";
    _analog = [[AnalogClockView alloc] init];
    _analog.accessibilityIdentifier = @"analog";
    [self.view addSubview:_analog];
    _date = [self label];

    _settings = [UIButton buttonWithType:UIButtonTypeSystem];
    [_settings setTitle:@"Settings" forState:UIControlStateNormal];
    _settings.tintColor = [UIColor colorWithWhite:1 alpha:0.8];
    [_settings addTarget:self action:@selector(openSettings) forControlEvents:UIControlEventTouchUpInside];
    [self.view addSubview:_settings];

    _timeFormat = [self formatWithPattern:@"h:mm"];
    _periodFormat = [self formatWithPattern:@"a"];
    _dateFormat = [self formatWithPattern:@"EEEE, MMMM d"];

    NSNotificationCenter *center = [NSNotificationCenter defaultCenter];
    [center addObserver:self selector:@selector(resume) name:UIApplicationDidBecomeActiveNotification object:nil];
    [center addObserver:self selector:@selector(pause) name:UIApplicationWillResignActiveNotification object:nil];
    [center addObserver:self selector:@selector(timeChanged) name:UIApplicationSignificantTimeChangeNotification object:nil];
    // These two can arrive on any thread.
    for (NSString *name in @[NSSystemClockDidChangeNotification, NSSystemTimeZoneDidChangeNotification]) {
        [center addObserver:self selector:@selector(timeChangedOnAnyThread) name:name object:nil];
    }
}

- (UILabel *)label {
    UILabel *label = [[UILabel alloc] init];
    label.textColor = [UIColor whiteColor];
    label.textAlignment = NSTextAlignmentCenter;
    label.adjustsFontSizeToFitWidth = YES;
    label.layer.shadowOpacity = 0.5;
    label.layer.shadowRadius = 6;
    label.layer.shadowOffset = CGSizeZero;
    label.layer.shouldRasterize = YES;
    label.layer.rasterizationScale = [UIScreen mainScreen].scale;
    [self.view addSubview:label];
    return label;
}

- (NSDateFormatter *)formatWithPattern:(NSString *)pattern {
    NSDateFormatter *format = [[NSDateFormatter alloc] init];
    format.locale = [NSLocale localeWithLocaleIdentifier:@"en_US_POSIX"];
    format.dateFormat = pattern;
    return format;
}

- (BOOL)prefersStatusBarHidden { return YES; }

- (UIInterfaceOrientationMask)supportedInterfaceOrientations { return UIInterfaceOrientationMaskAll; }

- (void)viewDidLayoutSubviews {
    [super viewDidLayoutSubviews];
    CGSize size = self.view.bounds.size;
    _photo.frame = self.view.bounds;
    _shade.frame = self.view.bounds;

    CGFloat digits = size.width * 0.24, dateHeight = 44, face = MIN(size.width, size.height) * 0.55;
    BOOL analog = [SettingsViewController usesAnalogClock];
    CGFloat height = (analog ? face : digits) + 16 + dateHeight, top = (size.height - height) / 2;
    _digital.frame = CGRectMake(24, top, size.width - 48, digits);
    _analog.frame = CGRectMake((size.width - face) / 2, top, face, face);
    _date.frame = CGRectMake(24, top + height - dateHeight, size.width - 48, dateHeight);
    _date.font = [UIFont systemFontOfSize:30 weight:UIFontWeightLight];
    _settings.frame = CGRectMake(size.width - 124, size.height - 68, 100, 44);
    [self showTime];
}

#pragma mark - Clock

- (void)showTime {
    NSDate *now = [NSDate date];
    NSString *time = [_timeFormat stringFromDate:now], *period = [_periodFormat stringFromDate:now];
    BOOL analog = [SettingsViewController usesAnalogClock];
    _digital.hidden = analog;
    _analog.hidden = !analog;
    if (analog) {
        _analog.date = now;
        _analog.accessibilityLabel = [NSString stringWithFormat:@"%@ %@", time, period];
    } else {
        CGFloat size = self.view.bounds.size.width * 0.2;
        NSMutableAttributedString *text = [[NSMutableAttributedString alloc] initWithString:time attributes:
            @{NSFontAttributeName: [UIFont systemFontOfSize:size weight:UIFontWeightThin]}];
        [text appendAttributedString:[[NSAttributedString alloc] initWithString:[@" " stringByAppendingString:period] attributes:
            @{NSFontAttributeName: [UIFont systemFontOfSize:size * 0.14 weight:UIFontWeightRegular]}]];
        _digital.attributedText = text;
    }
    _date.text = [_dateFormat stringFromDate:now];
}

// Reads the real time at each minute instead of counting, so it can't drift.
- (void)tick {
    [_clockTimer invalidate];
    [self showTime];
    NSTimeInterval now = [NSDate date].timeIntervalSince1970;
    _clockTimer = [NSTimer timerWithTimeInterval:60 - fmod(now, 60) + 0.02 target:self selector:@selector(tick) userInfo:nil repeats:NO];
    [[NSRunLoop mainRunLoop] addTimer:_clockTimer forMode:NSRunLoopCommonModes];
}

- (void)timeChangedOnAnyThread {
    dispatch_async(dispatch_get_main_queue(), ^{ [self timeChanged]; });
}

- (void)timeChanged {
    [NSTimeZone resetSystemTimeZone];
    for (NSDateFormatter *format in @[_timeFormat, _periodFormat, _dateFormat]) { format.timeZone = [NSTimeZone systemTimeZone]; }
    if (_clockTimer) { [self tick]; }
}

- (void)resume {
    [self timeChanged];
    [self tick];
    if (_shownName) { [self schedulePhoto]; } else { [self showNextPhoto]; }
}

- (void)pause {
    [_clockTimer invalidate];
    _clockTimer = nil;
    [_photoTimer invalidate];
    _photoTimer = nil;
}

#pragma mark - Photos

- (void)schedulePhoto {
    [_photoTimer invalidate];
    // Only the automated test sets this.
    NSTimeInterval interval = [[NSUserDefaults standardUserDefaults] doubleForKey:@"PhotoIntervalForTesting"];
    _photoTimer = [NSTimer scheduledTimerWithTimeInterval:interval > 0 ? interval : PhotoInterval target:self
                                                 selector:@selector(showNextPhoto) userInfo:nil repeats:NO];
}

- (void)showNextPhoto {
    [_photoTimer invalidate];
    _photoTimer = nil;
    NSString *shown = _shownName;
    dispatch_async(_photoQueue, ^{
        PhotoStore *store = [PhotoStore shared];
        NSArray<NSString *> *names = [store names];
        NSUInteger index = shown ? [names indexOfObject:shown] : NSNotFound;
        NSUInteger next = index == NSNotFound ? 0 : index + 1;
        NSString *name = nil;
        UIImage *image = nil;
        for (NSUInteger tries = 0; tries < names.count && !image; tries++) {
            name = names[(next + tries) % names.count];
            if ([name isEqualToString:shown]) { break; }
            image = [store decodedImageNamed:name];
        }
        dispatch_async(dispatch_get_main_queue(), ^{
            if (names.count == 0) {
                self->_photo.image = nil;
                self->_shownName = nil;
            } else if (image) {
                self->_shownName = name;
                [UIView transitionWithView:self->_photo duration:1.2 options:UIViewAnimationOptionTransitionCrossDissolve
                                animations:^{ self->_photo.image = image; } completion:nil];
            }
            if (names.count > 1 && self->_clockTimer) { [self schedulePhoto]; }
        });
    });
}

#pragma mark - Settings

- (void)openSettings {
    SettingsViewController *settings = [[SettingsViewController alloc] initWithStyle:UITableViewStyleGrouped];
    settings.delegate = self;
    UINavigationController *navigation = [[UINavigationController alloc] initWithRootViewController:settings];
    navigation.modalPresentationStyle = UIModalPresentationFormSheet;
    [self presentViewController:navigation animated:YES completion:nil];
}

- (void)settingsDidChangeClock {
    [self.view setNeedsLayout];
}

- (void)settingsDidChangePhotos {
    // Keep the current photo if it is still chosen; the next one comes at the usual time.
    if (_shownName && [[[PhotoStore shared] names] containsObject:_shownName]) { [self schedulePhoto]; }
    else { [self showNextPhoto]; }
}

@end
