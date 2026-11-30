package gtibd.addon;

// Generated from the shipped rocket OBJ meshes by tools/item-art/spaceports.py.
final class SpaceportFittings {
    record Profile(int feet, int azimuth, double contact, double footHeight, double fork, double hingeZ) {}
    static final Profile[] BY_TIER = {
        new Profile(3, 60, 1.33825, 0.09904, 0.52778, -0.71278),
        new Profile(3, 60, 1.39141, 0.13823, 0.57943, -0.76443),
        new Profile(4, 45, 1.34250, 0.23684, 0.62298, -0.80798),
        new Profile(4, 45, 1.84168, 0.19531, 0.73373, -0.91873),
        new Profile(3, 0, 2.07708, 0.20948, 0.59036, -0.77536),
        new Profile(4, 45, 1.87524, 0.21961, 0.63791, -0.82291),
        new Profile(4, 45, 2.57924, 0.21836, 0.76009, -0.94509),
    };

    private SpaceportFittings() {}
}
