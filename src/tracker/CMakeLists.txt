add_library(tracker_parts STATIC
    autostart.cpp com.cpp daily_backups.cpp folders.cpp options.cpp program_name.cpp sampler.cpp
    text.cpp tray.cpp video.cpp windows_error.cpp)
target_link_libraries(tracker_parts PUBLIC core db PRIVATE ole32 powrprof wtsapi32)
target_compile_definitions(tracker_parts PRIVATE TRACKER_VERSION="${PROJECT_VERSION}")
use_quality(tracker_parts)

add_executable(tracker WIN32 main.cpp tracker.rc)
set_source_files_properties(tracker.rc PROPERTIES OBJECT_DEPENDS ${CMAKE_CURRENT_SOURCE_DIR}/tracker.ico)
target_link_libraries(tracker PRIVATE tracker_parts core db server)
use_quality(tracker)
