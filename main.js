// IMPORTANTE: DESHABILITAR CACHE npx http-server -c-1 y hacer hard refresh
// con shift + ctrl + R para asegurar que se actualize el código

// Para desarrollo futuro: Cuando una prueba expire, eliminarla de la lista 
// y agregar una nueva que no haya sido mostrada

// TODO: Botar pruebas cuyas fechas hayan expirado después de parsear JSON

const max_pruebas_length = 8;

let json_pruebas = null;
let arreglo_pruebas = null;

// Leer JSON en la web
// Ejemplo de IIFE: Immediatly Invoked Function Expression
(async () => {
	try {
		// cuidado con las direcciones './' != '/'?
		const response = await fetch('./datos/pruebas.json');

		if (!response.ok) {
			throw new Error(`Error HTTP: estatus: ${response.status}`);
		}

		// cuidado, no es lo mismo que usar JSON.parse()
		json_pruebas = await response.json();
		console.log("Datos cargados correctamente", json_pruebas);
		main();

	} catch (error) {
		console.error("Detalles del error:", error);
	}
})();


function main() {
	arreglo_pruebas = Array.from(json_pruebas.tests);

	// Añadir a las pruebas los segundos restantes según su fecha respectiva
	for (let i = 0; i < arreglo_pruebas.length; i++) {
		let total_seconds = Math.floor((new Date(arreglo_pruebas[i].testDate).getTime() - new Date().getTime()) / 1000);
		arreglo_pruebas[i].testRemainingSeconds = total_seconds;
	}

	// Los tres comentarios siguientes serán innecesarios? Debería escribir solo uno?

	// filtrar fechas expiradas
	arreglo_pruebas = arreglo_pruebas.filter(prueba => prueba.testRemainingSeconds > 0);

	// definir largo apropiado para el arreglo a utilizar
	const pruebas_length = Math.min(max_pruebas_length, arreglo_pruebas.length);

	// ordenar arreglo de manera ascendente
	arreglo_pruebas.sort((a, b) => a.testDate.localeCompare(b.testDate));


	/* Crear pruebas como elementos HTML y agregarlas al documento
	// Podría haber dividido este loop en dos para mayor claridad pero en ese caso
	// necesitaría volver a definir variables para acceder a los apartados static y dynamic
	// terminé haciendo eso en setInterval más adelante, hay una buena alternativa?
	*/
	const pruebas_html = Array(pruebas_length);
	for (let i = 0; i < pruebas_length; i++) {
		pruebas_html[i] = document.createElement('div');
		const pruebas_html_static = document.createElement('p');
		let pruebas_html_dynamic = document.createElement('p');

		pruebas_html[i].className = 'prueba';
		pruebas_html_static.className = 'prueba-static';
		pruebas_html_dynamic.className = 'prueba-dynamic';

		pruebas_html_static.innerText = arreglo_pruebas[i].subjectId + " " + arreglo_pruebas[i].subjectName;
		
		// Facil no ver que se disminuye .testRemainingSeconds
		pruebas_html_dynamic = updateDateDynamic(arreglo_pruebas[i].testRemainingSeconds--, pruebas_html_dynamic);

		pruebas_html[i].appendChild(pruebas_html_static);
		pruebas_html[i].appendChild(pruebas_html_dynamic);
		document.getElementById("contenedor-pruebas").appendChild(pruebas_html[i]);
	}
		
	setInterval(() => {
		for (let i = 0; i < pruebas_length; i++) {
			let pruebas_html_dynamic = pruebas_html[i].querySelector('.prueba-dynamic');
			pruebas_html_dynamic = updateDateDynamic(arreglo_pruebas[i].testRemainingSeconds--, pruebas_html_dynamic);			
		}
	}, 1000);


	/* DESCARTADO: Se hará complicado asegurarse de que los datos se guardaron correctamente
	// mejor eliminar elementos de la lista si no cumplen
	// Escribir al archivo JSON las pruebas dejando de lado las que tienen fechas expiradas.
	Prefiero eliminar del arreglo las que tienen fechas expiradas y luego guardar el arreglo?
	-> Significa que el arreglo y los elementos html agregados no serán iguales en todo momento
	o prefiero, al momento de guardar el arreglo, seleccionar y guardar solo las pruebas con fechas no expiradas?
	-> No hay separación entre los elementos html y el arreglo, lo cual debería reducir errores,
	-> pero entonces el guardado de datos se transforma en dos acciones distinas, filtrar
	-> y después guardar datos, es eso un problema? 
	*/ 
}

// En que lugar debería ir esta función? al principio, en medio, al final del código o en otro archivo?
/**
 * Returns from seconds to remaining days, hours, minutes and seconds in days:hh:mm:ss format
 * @param {number} seconds
 * @returns {{days: number, hours: number, minutes: number, seconds: number}}
 */
function getSecondsToDate(seconds) {
	return {
		days: Math.floor(seconds / 60 / 60 / 24),
		hours: Math.floor(seconds / 60 / 60 % 24),
		minutes: Math.floor(seconds / 60 % 60),
		seconds: Math.floor(seconds % 60)
	};
}

/**
 * Adds 'por-expirar' class to an html element if it doesn't have it 
 * @param {HTMLElement} elem 
 */
function addExpiringClass(elem) {
	if (!elem.classList.contains('por-expirar')) {
		elem.classList.add('por-expirar')
	}
}

// Sería mejor si cambiara la variable en vez de retornar una copia actualizada
// Esta función debería encargarse de reducir los segundos totales en uno también?
// Como es más claro?
/**
 * Updates date to be in d:hh:mm:ss format with a lower bound of 0
 * @param {number} total_seconds 
 * @param {HTMLElement} prueba_html_dynamic 
 * @returns {prueba_html_dynamic: HTMLElement}
 */
function updateDateDynamic(total_seconds, prueba_html_dynamic) {
	total_seconds = Math.max(0, total_seconds);
	const prueba_date = getSecondsToDate(total_seconds);
	prueba_html_dynamic.innerText = 
		String(prueba_date.days) + ((prueba_date.days == 1) ? " día " : " días ") 
		+ String(prueba_date.hours).padStart(2, "0") + ":"
		+ String(prueba_date.minutes).padStart(2, "0") + ":"
		+ String(prueba_date.seconds).padStart(2, "0");
	
	if (prueba_date.days < 7) {
		addExpiringClass(prueba_html_dynamic)
	}
	return prueba_html_dynamic;
}