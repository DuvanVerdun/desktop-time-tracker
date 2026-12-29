add_library(activitywatch STATIC history.cpp)
target_link_libraries(activitywatch PUBLIC core PRIVATE web_libraries)
use_quality(activitywatch)
