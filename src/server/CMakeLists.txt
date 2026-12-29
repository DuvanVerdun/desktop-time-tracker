add_library(server STATIC server.cpp)
target_link_libraries(server PUBLIC activitywatch core db PRIVATE web_libraries)
use_quality(server)
