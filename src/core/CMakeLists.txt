add_library(core STATIC time_range.cpp)
target_include_directories(core PUBLIC ${PROJECT_SOURCE_DIR}/src)
use_quality(core)
