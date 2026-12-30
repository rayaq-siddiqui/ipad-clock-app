#import <XCTest/XCTest.h>

@interface StillUITests : XCTestCase
@end

@implementation StillUITests

- (void)setUp {
    self.continueAfterFailure = NO;
}

- (void)keepScreenshot:(NSString *)name {
    XCTAttachment *attachment = [XCTAttachment attachmentWithScreenshot:[XCUIScreen mainScreen].screenshot];
    attachment.name = name;
    attachment.lifetime = XCTAttachmentLifetimeKeepAlways;
    [self addAttachment:attachment];
}

- (NSData *)picture {
    return [XCUIScreen mainScreen].screenshot.PNGRepresentation;
}

- (void)openSettings:(XCUIApplication *)app {
    [app.buttons[@"Settings"] tap];
    XCTAssertTrue([app.staticTexts[@"Choose photos"] waitForExistenceWithTimeout:10]);
}

- (void)close:(XCUIApplication *)app {
    [app.navigationBars.buttons[@"Done"] tap];
    XCTAssertTrue([app.buttons[@"Settings"] waitForExistenceWithTimeout:10]);
    [NSThread sleepForTimeInterval:3];
}

// Expects a fresh install and at least three photos in the simulator's library.
- (void)testChoosingAClockAndPhotos {
    [XCUIDevice sharedDevice].orientation = UIDeviceOrientationLandscapeLeft;
    XCUIApplication *app = [[XCUIApplication alloc] init];
    app.launchArguments = @[@"-PhotoIntervalForTesting", @"6"];
    [app launch];
    XCTAssertTrue([app.staticTexts[@"digital"] waitForExistenceWithTimeout:30]);
    [self keepScreenshot:@"1-digital"];

    [self openSettings:app];
    [self keepScreenshot:@"2-settings"];
    [app.staticTexts[@"Analog"] tap];
    [app.staticTexts[@"Choose photos"] tap];

    XCUIApplication *system = [[XCUIApplication alloc] initWithBundleIdentifier:@"com.apple.springboard"];
    XCUIElement *allow = [system.buttons matchingPredicate:
        [NSPredicate predicateWithFormat:@"label BEGINSWITH 'Allow Full Access' OR label == 'Allow Access to All Photos' OR label == 'OK'"]].firstMatch;
    if ([allow waitForExistenceWithTimeout:10]) { [allow tap]; }

    XCTAssertTrue([app.navigationBars[@"0 of 99 chosen"] waitForExistenceWithTimeout:20]);
    for (NSUInteger i = 0; i < 3; i++) { [[app.collectionViews.cells elementBoundByIndex:i] tap]; }
    XCTAssertTrue(app.navigationBars[@"3 of 99 chosen"].exists);
    [NSThread sleepForTimeInterval:2];
    [self keepScreenshot:@"3-choosing"];
    [app.navigationBars.buttons[@"Save"] tap];

    NSPredicate *three = [NSPredicate predicateWithFormat:@"label BEGINSWITH '3 of 99 photos'"];
    XCTAssertTrue([[app.staticTexts matchingPredicate:three].firstMatch waitForExistenceWithTimeout:60]);
    [self close:app];
    XCTAssertTrue([app.descendantsMatchingType:XCUIElementTypeAny][@"analog"].exists);
    [self keepScreenshot:@"4-analog-photo"];

    NSData *before = [self picture];
    [NSThread sleepForTimeInterval:8];
    XCTAssertNotEqualObjects(before, [self picture], @"the photo should have changed");
    [self keepScreenshot:@"5-next-photo"];

    // The choices survive closing the app.
    [app terminate];
    [app launch];
    XCTAssertTrue([[app.descendantsMatchingType:XCUIElementTypeAny][@"analog"] waitForExistenceWithTimeout:30]);
    [self openSettings:app];
    XCTAssertTrue([app.staticTexts matchingPredicate:three].firstMatch.exists);
    [app.staticTexts[@"Digital"] tap];
    [self close:app];
    [XCUIDevice sharedDevice].orientation = UIDeviceOrientationPortrait;
    [NSThread sleepForTimeInterval:3];
    [self keepScreenshot:@"6-portrait"];

    // Unticking one in the grid takes just that one off the clock.
    [self openSettings:app];
    [app.staticTexts[@"Choose photos"] tap];
    XCTAssertTrue([app.navigationBars[@"3 of 99 chosen"] waitForExistenceWithTimeout:20]);
    [[app.collectionViews.cells elementBoundByIndex:0] tap];
    [app.navigationBars.buttons[@"Save"] tap];
    XCTAssertTrue([[app.staticTexts matchingPredicate:[NSPredicate predicateWithFormat:@"label BEGINSWITH '2 of 99 photos'"]].firstMatch
                   waitForExistenceWithTimeout:30]);

    [app.staticTexts[@"Remove all photos"] tap];
    [app.alerts.buttons[@"Remove"] tap];
    XCTAssertTrue([[app.staticTexts matchingPredicate:[NSPredicate predicateWithFormat:@"label BEGINSWITH '0 of 99 photos'"]].firstMatch
                   waitForExistenceWithTimeout:10]);
}

@end
