add_library(quality INTERFACE)
target_compile_options(quality INTERFACE /W4 /WX /permissive- /utf-8 /w14242 /w14254 /w14263 /w14265 /w14287 /w14296 /w14311 /w14545 /w14546 /w14547 /w14549 /w14555 /w14640 /w14826 /w14905 /w14906 /w14928)
target_compile_definitions(quality INTERFACE UNICODE _UNICODE NOMINMAX WIN32_LEAN_AND_MEAN)

if(TRACKER_LINT)
    find_program(CLANG_TIDY clang-tidy HINTS "$ENV{VCINSTALLDIR}/Tools/Llvm/x64/bin" REQUIRED)
endif()

function(use_quality target)
    target_link_libraries(${target} PRIVATE quality)
    if(TRACKER_LINT)
        set_target_properties(${target} PROPERTIES CXX_CLANG_TIDY "${CLANG_TIDY};--quiet;--extra-arg=/EHsc")
    endif()
endfunction()
