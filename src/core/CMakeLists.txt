add_library(core STATIC
    app_name.cpp browser_pages.cpp categories.cpp clock.cpp controls.cpp recorder.cpp search.cpp
    text.cpp time_range.cpp timeline.cpp totals.cpp website.cpp)
target_include_directories(core PUBLIC ${PROJECT_SOURCE_DIR}/src)
use_quality(core)
