
window.onload = function() {

var chart = new CanvasJS.Chart("chartContainer", {
	animationEnabled: true,
	//title: {
	//text: "Desktop Search Engine Market Share - 2016"
	//},
	data: [{
		type: "pie",
		startAngle: 270,
		yValueFormatString: "##0\"%\"",
		indexLabel: "{label} {y}",
		dataPoints: [
			{y: 10, label: "Planning & Requirement Gathering"},
			{y: 25, label: "Design"},
			{y: 40, label: "Development"},
			{y: 15, label: "Testing & QA"},
			{y: 10, label: "Deployment"}
		]
	}]
});
chart.render();

}