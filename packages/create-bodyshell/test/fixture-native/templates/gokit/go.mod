module gokit

go 1.26.0

require (
	// @bodyshell:if component:meter || component:gauge
	example.com/bars/v2 v2.1.0
	// @bodyshell:end
	example.com/colour v1.3.0
	example.com/tui/v2 v2.2.0
)

require (
	// @bodyshell:if component:meter
	example.com/spring v0.2.0 // indirect
	// @bodyshell:end
	example.com/width v0.4.0 // indirect
)
