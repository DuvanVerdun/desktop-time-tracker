add_executable(tracker WIN32 main.cpp)
target_link_libraries(tracker PRIVATE core)
use_quality(tracker)
