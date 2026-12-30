#import "PhotoPickerController.h"
#import "PhotoStore.h"

static const CGFloat CellSize = 124;
static const CGFloat LongestSide = 1024;

@interface PhotoCell : UICollectionViewCell
@property (nonatomic, strong) UIImageView *imageView;
@property (nonatomic, strong) UILabel *tick;
@property (nonatomic) PHImageRequestID request;
@end

@implementation PhotoCell

- (instancetype)initWithFrame:(CGRect)frame {
    if ((self = [super initWithFrame:frame])) {
        _imageView = [[UIImageView alloc] initWithFrame:self.contentView.bounds];
        _imageView.autoresizingMask = UIViewAutoresizingFlexibleWidth | UIViewAutoresizingFlexibleHeight;
        _imageView.contentMode = UIViewContentModeScaleAspectFill;
        _imageView.clipsToBounds = YES;
        _imageView.backgroundColor = [UIColor lightGrayColor];
        [self.contentView addSubview:_imageView];
        _tick = [[UILabel alloc] initWithFrame:CGRectMake(frame.size.width - 34, frame.size.height - 34, 28, 28)];
        _tick.text = @"✓";
        _tick.textAlignment = NSTextAlignmentCenter;
        _tick.font = [UIFont boldSystemFontOfSize:18];
        _tick.textColor = [UIColor whiteColor];
        _tick.backgroundColor = [UIColor colorWithRed:0 green:0.48 blue:1 alpha:1];
        _tick.layer.cornerRadius = 14;
        _tick.layer.masksToBounds = YES;
        [self.contentView addSubview:_tick];
        self.isAccessibilityElement = YES;
        self.accessibilityLabel = @"Photo";
    }
    return self;
}

- (void)setChosen:(BOOL)chosen {
    self.tick.hidden = !chosen;
    self.imageView.alpha = chosen ? 0.7 : 1;
    self.accessibilityTraits = UIAccessibilityTraitImage | (chosen ? UIAccessibilityTraitSelected : 0);
}

@end

@implementation PhotoPickerController {
    PHFetchResult<PHAsset *> *_assets;
    NSMutableSet<NSString *> *_chosen;
    NSSet<NSString *> *_saved;
    NSUInteger _keptElsewhere;
}

- (instancetype)init {
    UICollectionViewFlowLayout *layout = [[UICollectionViewFlowLayout alloc] init];
    layout.itemSize = CGSizeMake(CellSize, CellSize);
    layout.minimumInteritemSpacing = 4;
    layout.minimumLineSpacing = 4;
    layout.sectionInset = UIEdgeInsetsMake(8, 8, 8, 8);
    return [super initWithCollectionViewLayout:layout];
}

- (void)viewDidLoad {
    [super viewDidLoad];
    self.collectionView.backgroundColor = [UIColor whiteColor];
    [self.collectionView registerClass:[PhotoCell class] forCellWithReuseIdentifier:@"photo"];
    self.navigationItem.rightBarButtonItem = [[UIBarButtonItem alloc] initWithBarButtonSystemItem:UIBarButtonSystemItemSave
                                                                                          target:self action:@selector(save)];
    PHFetchOptions *options = [[PHFetchOptions alloc] init];
    options.sortDescriptors = @[[NSSortDescriptor sortDescriptorWithKey:@"creationDate" ascending:NO]];
    _assets = [PHAsset fetchAssetsWithMediaType:PHAssetMediaTypeImage options:options];
    _chosen = [NSMutableSet set];
    NSArray *copies = [[PhotoStore shared] identifiers];
    for (PHAsset *asset in [PHAsset fetchAssetsWithLocalIdentifiers:copies options:nil]) { [_chosen addObject:asset.localIdentifier]; }
    _saved = [_chosen copy];
    // Copies whose original has since been deleted still count towards the limit.
    _keptElsewhere = copies.count - _chosen.count;
    [self showCount];
}

- (void)showCount {
    self.title = [NSString stringWithFormat:@"%lu of %lu chosen", (unsigned long)(_chosen.count + _keptElsewhere), (unsigned long)PhotoStoreLimit];
}

- (NSInteger)collectionView:(UICollectionView *)view numberOfItemsInSection:(NSInteger)section {
    return _assets.count;
}

- (UICollectionViewCell *)collectionView:(UICollectionView *)view cellForItemAtIndexPath:(NSIndexPath *)path {
    PhotoCell *cell = [view dequeueReusableCellWithReuseIdentifier:@"photo" forIndexPath:path];
    PHAsset *asset = _assets[path.item];
    [[PHImageManager defaultManager] cancelImageRequest:cell.request];
    cell.imageView.image = nil;
    CGFloat pixels = CellSize * [UIScreen mainScreen].scale;
    cell.request = [[PHImageManager defaultManager] requestImageForAsset:asset targetSize:CGSizeMake(pixels, pixels)
        contentMode:PHImageContentModeAspectFill options:nil resultHandler:^(UIImage *image, NSDictionary *info) {
            if (image) { cell.imageView.image = image; }
        }];
    [cell setChosen:[_chosen containsObject:asset.localIdentifier]];
    return cell;
}

- (void)collectionView:(UICollectionView *)view didSelectItemAtIndexPath:(NSIndexPath *)path {
    NSString *identifier = _assets[path.item].localIdentifier;
    if ([_chosen containsObject:identifier]) { [_chosen removeObject:identifier]; }
    else if (_chosen.count + _keptElsewhere < PhotoStoreLimit) { [_chosen addObject:identifier]; }
    [(PhotoCell *)[view cellForItemAtIndexPath:path] setChosen:[_chosen containsObject:identifier]];
    [self showCount];
}

// Copies one photo at a time, so a big selection never fills the iPad's memory.
- (void)save {
    self.navigationItem.rightBarButtonItem.enabled = NO;
    self.navigationItem.hidesBackButton = YES;
    self.collectionView.userInteractionEnabled = NO;
    NSMutableSet *added = [_chosen mutableCopy], *removed = [_saved mutableCopy];
    [added minusSet:_saved];
    [removed minusSet:_chosen];
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^{
        PhotoStore *store = [PhotoStore shared];
        for (NSString *identifier in removed) { [store removePhotoWithIdentifier:identifier]; }
        PHFetchResult<PHAsset *> *assets = [PHAsset fetchAssetsWithLocalIdentifiers:added.allObjects options:nil];
        PHImageRequestOptions *options = [[PHImageRequestOptions alloc] init];
        options.synchronous = YES;
        options.networkAccessAllowed = YES;
        options.deliveryMode = PHImageRequestOptionsDeliveryModeHighQualityFormat;
        options.resizeMode = PHImageRequestOptionsResizeModeExact;
        __block NSUInteger failed = added.count - assets.count;
        [assets enumerateObjectsUsingBlock:^(PHAsset *asset, NSUInteger index, BOOL *stop) {
            @autoreleasepool {
                dispatch_async(dispatch_get_main_queue(), ^{
                    self.title = [NSString stringWithFormat:@"Copying %lu of %lu…", (unsigned long)index + 1, (unsigned long)assets.count];
                });
                __block BOOL saved = NO;
                [[PHImageManager defaultManager] requestImageForAsset:asset targetSize:CGSizeMake(LongestSide, LongestSide)
                    contentMode:PHImageContentModeAspectFit options:options resultHandler:^(UIImage *image, NSDictionary *info) {
                        saved = image && [store saveImage:image identifier:asset.localIdentifier];
                    }];
                if (!saved) { failed++; }
            }
        }];
        dispatch_async(dispatch_get_main_queue(), ^{ self.finished(failed); });
    });
}

@end
