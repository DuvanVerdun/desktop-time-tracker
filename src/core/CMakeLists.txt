add_library(core STATIC controls.cpp recorder.cpp time_range.cpp timeline.cpp)
target_include_directories(core PUBLIC ${PROJECT_SOURCE_DIR}/src)
use_quality(core)
