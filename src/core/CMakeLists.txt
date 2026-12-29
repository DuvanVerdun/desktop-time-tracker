add_library(core STATIC 
    app_name.cpp controls.cpp recorder.cpp text.cpp time_range.cpp timeline.cpp totals.cpp)
target_include_directories(core PUBLIC ${PROJECT_SOURCE_DIR}/src)
use_quality(core)
